const crypto = require('crypto');
const { supabaseAdmin } = require('../config/supabase');

// Bộ nhớ cache tạm thời lưu trữ mã OTP
const otpStore = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [email, data] of otpStore.entries()) {
    if (data.expiresAt < now) {
      otpStore.delete(email);
    }
  }
}, 60 * 1000);

// Lấy hồ sơ tài khoản
async function getProfile(req, res) {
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
}

// Cập nhật thông tin hồ sơ
async function updateProfile(req, res) {
  const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
  if (!fullName || fullName.length > 100) {
    return res.status(400).json({ error: 'Họ tên phải có từ 1 đến 100 ký tự.' });
  }
  try {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', req.user.id)
      .select('id, full_name, email, role, credit_balance, created_at')
      .single();
    if (error) return res.status(500).json({ error: `Không thể cập nhật hồ sơ: ${error.message}` });
    return res.json({ profile });
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi máy chủ khi cập nhật hồ sơ.' });
  }
}

// Đăng ký tài khoản
async function register(req, res) {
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
}

// Quên mật khẩu - gửi OTP
async function forgotPassword(req, res) {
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
}

// Xác thực OTP
async function verifyOtp(req, res) {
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
}

// Đặt lại mật khẩu mới
async function resetPassword(req, res) {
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
}

module.exports = {
  getProfile,
  updateProfile,
  register,
  forgotPassword,
  verifyOtp,
  resetPassword,
};
