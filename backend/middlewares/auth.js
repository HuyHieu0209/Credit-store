const { supabaseAdmin } = require('../config/supabase');

// Middleware xác thực JWT token từ client (bắt buộc)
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

module.exports = {
  authenticateToken,
  optionalAuth,
};
