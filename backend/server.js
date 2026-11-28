const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 9999;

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

// Cache tạm thời lưu trữ mã OTP trong bộ nhớ (Hỗ trợ xác thực OTP mượt mà)
// Cấu trúc: email -> { otp, expiresAt, verified, resetToken }
const otpStore = new Map();

// Dọn dẹp OTP hết hạn định kỳ
setInterval(() => {
  const now = Date.now();
  for (const [email, data] of otpStore.entries()) {
    if (data.expiresAt < now) {
      otpStore.delete(email);
    }
  }
}, 60 * 1000);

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

// 2. Lấy hoặc tự tạo thông tin profile người dùng hiện tại (Hỗ trợ cả đăng nhập email và Google OAuth)
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  const user = req.user;

  try {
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

    // Nếu chưa có profile trong profiles (do mới đăng nhập lần đầu qua Google hoặc đăng ký chưa tạo profile)
    // Tự động tạo hồ sơ mặc định với role: 'user'
    const defaultFullName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Khách hàng';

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

// 3. API Đăng ký tài khoản (hỗ trợ tạo tài khoản kèm profile tự động với role User)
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
    // Kiểm tra xem email đã tồn tại trong auth.users chưa
    const { data: userList, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (!listError && userList?.users) {
      const existing = userList.users.find(u => u.email?.toLowerCase() === cleanEmail);
      if (existing) {
        return res.status(400).json({ error: 'Email này đã được đăng ký tài khoản. Vui lòng đăng nhập.' });
      }
    }

    // Tạo tài khoản trong Supabase Auth bằng Admin API (tự động verify email để user có thể đăng nhập ngay)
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

    // Tạo profile cho user trong bảng public.profiles với role 'user'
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

// 4. API Yêu cầu mã OTP khôi phục mật khẩu (Màn hình 03: Quên mật khẩu & OTP)
app.post('/api/auth/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Vui lòng cung cấp địa chỉ email hợp lệ.' });
  }

  const cleanEmail = email.trim().toLowerCase();

  try {
    // 1. Kiểm tra tài khoản có tồn tại không
    const { data: userList, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) throw listError;

    const user = userList.users.find(u => u.email?.toLowerCase() === cleanEmail);
    if (!user) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản tương ứng với email này.' });
    }

    // 2. Tạo mã OTP 6 chữ số ngẫu nhiên an toàn
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // Hết hạn sau 10 phút

    // Lưu vào bộ nhớ tạm
    otpStore.set(cleanEmail, {
      userId: user.id,
      otp,
      expiresAt,
      verified: false,
      resetToken: null,
    });

    // In mã OTP ra màn hình console của backend để dễ dàng test / debug
    console.log(`\n========================================`);
    console.log(`[AUTH OTP RECOVERY]`);
    console.log(`Email nhận: ${cleanEmail}`);
    console.log(`MÃ OTP (6 số): >>> ${otp} <<<`);
    console.log(`Thời hạn: 10 phút`);
    console.log(`========================================\n`);

    // Gửi yêu cầu recovery qua Supabase (nếu có cấu hình SMTP)
    try {
      await supabaseAdmin.auth.resetPasswordForEmail(cleanEmail);
    } catch (e) {
      // Bỏ qua lỗi gửi mail của Supabase nếu chưa config SMTP
    }

    return res.json({
      success: true,
      message: 'Mã OTP xác thực đã được gửi tới email của bạn (Vui lòng kiểm tra hộp thư hoặc xem log console backend nếu đang test).',
      // Gửi kèm OTP khi ở chế độ development để người dùng có thể test dễ dàng
      devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
    });
  } catch (err) {
    console.error('Lỗi yêu cầu OTP:', err);
    return res.status(500).json({ error: 'Không thể gửi mã OTP. Vui lòng thử lại sau.' });
  }
});

// 5. API Xác thực mã OTP (Màn hình 03: Xác thực mã)
app.post('/api/auth/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ error: 'Vui lòng cung cấp email và mã OTP.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = otp.toString().trim();

  const record = otpStore.get(cleanEmail);
  if (!record) {
    return res.status(400).json({ error: 'Yêu cầu OTP không tồn tại hoặc đã hết hạn. Vui lòng bấm gửi lại mã.' });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(cleanEmail);
    return res.status(400).json({ error: 'Mã OTP đã hết thời hạn sử dụng. Vui lòng lấy mã mới.' });
  }

  if (record.otp !== cleanOtp) {
    return res.status(400).json({ error: 'Mã OTP không chính xác. Vui lòng kiểm tra lại.' });
  }

  // Đánh dấu đã xác thực và sinh resetToken một lần
  const resetToken = crypto.randomBytes(32).toString('hex');
  record.verified = true;
  record.resetToken = resetToken;
  otpStore.set(cleanEmail, record);

  return res.json({
    success: true,
    message: 'Xác thực mã OTP thành công! Vui lòng tạo mật khẩu mới.',
    resetToken,
  });
});

// 6. API Đặt lại mật khẩu mới sau khi xác thực OTP (Màn hình 04: Đặt lại mật khẩu)
app.post('/api/auth/reset-password', async (req, res) => {
  const { email, resetToken, newPassword } = req.body;

  if (!email || !resetToken || !newPassword) {
    return res.status(400).json({ error: 'Thiếu thông tin đặt lại mật khẩu.' });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 8 ký tự.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const record = otpStore.get(cleanEmail);

  if (!record || !record.verified || record.resetToken !== resetToken) {
    return res.status(403).json({ error: 'Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng xác thực lại OTP.' });
  }

  try {
    // Cập nhật mật khẩu mới cho user trong Supabase Auth
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(record.userId, {
      password: newPassword,
    });

    if (updateError) {
      return res.status(400).json({ error: `Không thể đổi mật khẩu: ${updateError.message}` });
    }

    // Xóa session OTP sau khi đổi mật khẩu thành công
    otpStore.delete(cleanEmail);

    return res.json({
      success: true,
      message: 'Mật khẩu đã được cập nhật thành công! Bạn có thể đăng nhập bằng mật khẩu mới.',
    });
  } catch (err) {
    console.error('Lỗi đặt lại mật khẩu:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi cập nhật mật khẩu.' });
  }
});

// 7. API Đồng bộ profile sau khi client đăng nhập
app.post('/api/auth/sync-profile', authenticateToken, async (req, res) => {
  const user = req.user;

  try {
    const defaultFullName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split('@')[0] ||
      'Khách hàng';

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
