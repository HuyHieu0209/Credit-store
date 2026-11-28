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

// Cache tạm thời lưu trữ mã OTP trong bộ nhớ
const otpStore = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [email, data] of otpStore.entries()) {
    if (data.expiresAt < now) {
      otpStore.delete(email);
    }
  }
}, 60 * 1000);

// Middleware xác thực JWT token từ client (nếu có)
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

// Middleware tùy chọn: lấy user nếu có token hợp lệ
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) return next();

  try {
    const { data: { user } } = await supabaseAdmin.auth.getUser(token);
    if (user) req.user = user;
  } catch {
    // Bỏ qua lỗi nếu token không hợp lệ
  }
  next();
}

// Helper: Chuẩn hóa dữ liệu gói credit tương thích với giao diện Storefront & Checkout
function normalizePackage(pkg) {
  const defaultFeatures = [
    `Cộng ngay ${pkg.credits.toLocaleString('vi-VN')} Credits vào tài khoản`,
    'Không giới hạn thời gian sử dụng số dư',
    'Thanh toán chuyển khoản quét mã VietQR qua SePay',
    'Hỗ trợ xuất hóa đơn và đối soát nhanh 24/7',
  ];

  return {
    id: pkg.id,
    name: pkg.title,
    title: pkg.title,
    slug: (pkg.title || '').toLowerCase().replace(/[^a-z0-9]/g, '-'),
    target_audience: pkg.description || 'Gói nạp credit tiêu chuẩn',
    description: pkg.description || 'Gói nạp credit tiêu chuẩn',
    credits: pkg.credits,
    price_vnd: pkg.price,
    price: pkg.price,
    is_popular: pkg.credits === 5000,
    is_active: pkg.is_active ?? true,
    sort_order: pkg.price,
    features: defaultFeatures,
    created_at: pkg.created_at,
  };
}

// ==================== 1. HEALTH CHECK ====================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Credit-store backend is running on port ' + PORT });
});

// ==================== 2. MÀN HÌNH 05: DANH SÁCH GÓI CREDIT (STOREFRONT) ====================
app.get('/api/packages', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('credit_packages')
      .select('*')
      .eq('is_active', true)
      .order('price', { ascending: true });

    if (error) {
      console.error('Lỗi lấy danh sách gói:', error);
      return res.status(500).json({ error: 'Không thể tải danh sách gói credit: ' + error.message });
    }

    const packages = (data || []).map(normalizePackage);
    return res.json({ packages });
  } catch (err) {
    console.error('Lỗi máy chủ khi lấy gói credit:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi lấy danh sách gói.' });
  }
});

// ==================== 3. MÀN HÌNH 06: CHI TIẾT GÓI CREDIT ====================
app.get('/api/packages/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const { data: pkg, error } = await supabaseAdmin
      .from('credit_packages')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error || !pkg) {
      return res.status(404).json({ error: 'Không tìm thấy gói credit này.' });
    }

    return res.json({ package: normalizePackage(pkg) });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi máy chủ khi lấy thông tin gói.' });
  }
});

// ==================== 4. MÀN HÌNH 06: TẠO ĐƠN HÀNG (NÚT MUA HÀNG) ====================
app.post('/api/orders', optionalAuth, async (req, res) => {
  const { packageId, quantity = 1, buyerName, buyerEmail } = req.body;

  if (!packageId) {
    return res.status(400).json({ error: 'Vui lòng chọn gói credit cần mua.' });
  }

  const numQuantity = Math.max(1, parseInt(quantity, 10) || 1);

  try {
    // 1. Kiểm tra gói credit trong database
    const { data: pkg, error: pkgError } = await supabaseAdmin
      .from('credit_packages')
      .select('*')
      .eq('id', packageId)
      .eq('is_active', true)
      .maybeSingle();

    if (pkgError || !pkg) {
      return res.status(404).json({ error: 'Gói credit không tồn tại hoặc đã tạm dừng bán.' });
    }

    // 2. Xác định tài khoản mua (user_id)
    let userId = req.user?.id;

    if (!userId && buyerEmail) {
      // Tìm profile theo email của người mua nếu chưa truyền token
      const cleanEmail = buyerEmail.trim().toLowerCase();
      const { data: userProfile } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (userProfile) {
        userId = userProfile.id;
      }
    }

    if (!userId) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập trước khi tạo đơn hàng.' });
    }

    // 3. Tính toán tổng tiền và số credits
    const totalPrice = pkg.price * numQuantity;
    const totalCredits = pkg.credits * numQuantity;
    const orderCode = `DH${Date.now().toString().slice(-8)}`;

    // 4. Tạo bản ghi đơn hàng thật trong bảng orders
    const newOrder = {
      order_code: orderCode,
      user_id: userId,
      package_id: pkg.id,
      amount: totalPrice,
      credits_granted: totalCredits,
      status: 'pending', // Chờ thanh toán
      created_at: new Date().toISOString(),
    };

    const { data: createdOrder, error: orderError } = await supabaseAdmin
      .from('orders')
      .insert(newOrder)
      .select('*')
      .single();

    if (orderError) {
      console.error('Lỗi tạo đơn hàng trong orders:', orderError);
      return res.status(500).json({ error: 'Không thể tạo đơn hàng: ' + orderError.message });
    }

    // 5. Nội dung chuyển khoản QR SePay (SEVQR <mã-đơn>)
    const transferContent = `SEVQR ${orderCode}`;

    return res.status(201).json({
      success: true,
      message: 'Tạo đơn hàng thành công!',
      order: {
        ...createdOrder,
        package_name: pkg.title,
        quantity: numQuantity,
        transfer_content: transferContent,
        buyer_name: buyerName || req.user?.user_metadata?.full_name || 'Khách hàng',
        buyer_email: buyerEmail || req.user?.email,
      },
      package: normalizePackage(pkg),
    });
  } catch (err) {
    console.error('Lỗi xử lý tạo đơn hàng:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi tạo đơn hàng.' });
  }
});

// ==================== 5. CHI TIẾT ĐƠN HÀNG ====================
app.get('/api/orders/:id', optionalAuth, async (req, res) => {
  const { id } = req.params;
  try {
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select('*, credit_packages(*), profiles(full_name, email)')
      .or(`id.eq.${id},order_code.eq.${id}`)
      .maybeSingle();

    if (error || !order) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi máy chủ khi truy vấn đơn hàng.' });
  }
});

// ==================== 6. AUTH ROUTES (PROFILE & REGISTER) ====================
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  const user = req.user;

  try {
    const { data: profile, error: selectError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email, role, credit_balance, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (selectError) {
      return res.status(500).json({ error: `Lỗi truy vấn hồ sơ: ${selectError.message}` });
    }

    if (profile) {
      return res.json({ profile });
    }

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
      return res.status(500).json({ error: `Không thể tạo hồ sơ mới: ${insertError.message}` });
    }

    return res.status(201).json({ profile: insertedProfile });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi máy chủ khi lấy thông tin hồ sơ.' });
  }
});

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
    const { data: userList, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (!listError && userList?.users) {
      const existing = userList.users.find(u => u.email?.toLowerCase() === cleanEmail);
      if (existing) {
        return res.status(400).json({ error: 'Email này đã được đăng ký tài khoản. Vui lòng đăng nhập.' });
      }
    }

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

    await supabaseAdmin.from('profiles').upsert({
      id: newUser.id,
      full_name: cleanFullName,
      email: cleanEmail,
      role: 'user',
      credit_balance: 0,
    }, { onConflict: 'id' });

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
    return res.status(500).json({ error: 'Lỗi máy chủ khi đăng ký tài khoản.' });
  }
});

// ==================== 7. QUÊN MẬT KHẨU & OTP ====================
app.post('/api/auth/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Vui lòng cung cấp địa chỉ email hợp lệ.' });
  }

  const cleanEmail = email.trim().toLowerCase();

  try {
    const { data: userList, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) throw listError;

    const user = userList.users.find(u => u.email?.toLowerCase() === cleanEmail);
    if (!user) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản tương ứng với email này.' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    otpStore.set(cleanEmail, {
      userId: user.id,
      otp,
      expiresAt,
      verified: false,
      resetToken: null,
    });

    console.log(`\n========================================`);
    console.log(`[AUTH OTP RECOVERY]`);
    console.log(`Email nhận: ${cleanEmail}`);
    console.log(`MÃ OTP (6 số): >>> ${otp} <<<`);
    console.log(`========================================\n`);

    try {
      await supabaseAdmin.auth.resetPasswordForEmail(cleanEmail);
    } catch {
      // Bỏ qua lỗi gửi mail nếu chưa cấu hình custom SMTP
    }

    return res.json({
      success: true,
      message: 'Mã OTP xác thực đã được gửi tới email của bạn.',
      devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Không thể gửi mã OTP. Vui lòng thử lại sau.' });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ error: 'Vui lòng cung cấp email và mã OTP.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanOtp = otp.toString().trim();

  const record = otpStore.get(cleanEmail);
  if (!record) {
    return res.status(400).json({ error: 'Yêu cầu OTP không tồn tại hoặc đã hết hạn.' });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(cleanEmail);
    return res.status(400).json({ error: 'Mã OTP đã hết thời hạn sử dụng.' });
  }

  if (record.otp !== cleanOtp) {
    return res.status(400).json({ error: 'Mã OTP không chính xác. Vui lòng kiểm tra lại.' });
  }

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
    return res.status(403).json({ error: 'Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.' });
  }

  try {
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(record.userId, {
      password: newPassword,
    });

    if (updateError) {
      return res.status(400).json({ error: `Không thể đổi mật khẩu: ${updateError.message}` });
    }

    otpStore.delete(cleanEmail);

    return res.json({
      success: true,
      message: 'Mật khẩu đã được cập nhật thành công! Bạn có thể đăng nhập bằng mật khẩu mới.',
    });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi máy chủ khi cập nhật mật khẩu.' });
  }
});

app.listen(PORT, () => {
  console.log(`Credit-store backend server listening on http://localhost:${PORT}`);
});
