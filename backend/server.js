const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Khởi tạo Supabase Admin Client với Service Secret Key (Bypass RLS)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
  console.warn('CẢNH BÁO: SUPABASE_URL hoặc SUPABASE_SECRET_KEY chưa được thiết lập trong backend/.env');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseSecretKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

// Middleware xác thực JWT token từ client (gửi qua header Authorization: Bearer <token>)
async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ error: 'Không tìm thấy token xác thực.' });
  }

  try {
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn.' });
    }
    req.user = user;
    next();
  } catch (err) {
    console.error('Lỗi xác thực token:', err);
    return res.status(500).json({ error: 'Lỗi kiểm tra xác thực hệ thống.' });
  }
}

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Credit-store backend is running' });
});

// 2. Lấy hoặc tự tạo thông tin profile người dùng hiện tại
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  const user = req.user;

  try {
    // Truy vấn profile từ bảng profiles
    const { data: profile, error: selectError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email, role, credit_balance, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (selectError) {
      console.error('Lỗi truy vấn profiles:', selectError);
      return res.status(500).json({ error: `Lỗi truy vấn hồ sơ: ${selectError.message}` });
    }

    if (profile) {
      return res.json({ profile });
    }

    // Nếu chưa có profile trong profiles (do trigger chưa tạo hoặc tạo tài khoản từ trước)
    // Tự động tạo hồ sơ mặc định với role: 'user'
    const defaultFullName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Khách hàng';
    const newProfile = {
      id: user.id,
      full_name: defaultFullName,
      email: user.email,
      role: 'user',
      credit_balance: 0,
      created_at: new Date().toISOString(),
    };

    const { data: insertedProfile, error: insertError } = await supabaseAdmin
      .from('profiles')
      .insert(newProfile)
      .select('id, full_name, email, role, credit_balance, created_at')
      .single();

    if (insertError) {
      console.error('Lỗi khởi tạo hồ sơ:', insertError);
      return res.status(500).json({ error: `Không thể tạo hồ sơ mới: ${insertError.message}` });
    }

    return res.status(201).json({ profile: insertedProfile });
  } catch (err) {
    console.error('Lỗi xử lý profile:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi lấy thông tin hồ sơ.' });
  }
});

// 3. API Đăng ký tài khoản (hỗ trợ tạo tài khoản kèm profile tự động)
app.post('/api/auth/register', async (req, res) => {
  const { fullName, email, password } = req.body;

  if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
    return res.status(400).json({ error: 'Họ và tên không được để trống.' });
  }
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Email không hợp lệ.' });
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 8 ký tự.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanFullName = fullName.trim();

  try {
    // 1. Kiểm tra xem email đã tồn tại trong auth.users chưa
    const { data: userList, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (!listError && userList?.users) {
      const existing = userList.users.find(u => u.email?.toLowerCase() === cleanEmail);
      if (existing) {
        return res.status(400).json({ error: 'Email này đã được đăng ký tài khoản. Vui lòng đăng nhập.' });
      }
    }

    // 2. Tạo tài khoản trong Supabase Auth bằng Admin API (tự động verify email để user có thể đăng nhập ngay)
    const { data: createdAuth, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: cleanEmail,
      password: password,
      email_confirm: true,
      user_metadata: { full_name: cleanFullName },
    });

    if (createError) {
      return res.status(400).json({ error: createError.message || 'Không thể tạo tài khoản.' });
    }

    const newUser = createdAuth.user;

    // 3. Tạo profile cho user trong bảng public.profiles
    const { error: profileError } = await supabaseAdmin.from('profiles').upsert({
      id: newUser.id,
      full_name: cleanFullName,
      email: cleanEmail,
      role: 'user',
      credit_balance: 0,
    }, { onConflict: 'id' });

    if (profileError) {
      console.warn('Cảnh báo: Không thể tạo profile ngay lập tức:', profileError.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công! Bạn có thể đăng nhập ngay bây giờ.',
      user: {
        id: newUser.id,
        email: cleanEmail,
        fullName: cleanFullName,
      },
    });
  } catch (err) {
    console.error('Lỗi xử lý đăng ký:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi đăng ký tài khoản.' });
  }
});

// 4. API Đồng bộ profile sau khi client đăng nhập
app.post('/api/auth/sync-profile', authenticateToken, async (req, res) => {
  const user = req.user;

  try {
    const defaultFullName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Khách hàng';
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: user.id,
        full_name: defaultFullName,
        email: user.email,
        role: 'user',
      }, { onConflict: 'id', ignoreDuplicates: true })
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json({ success: true, profile });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Credit-store backend server listening on http://localhost:${PORT}`);
});
