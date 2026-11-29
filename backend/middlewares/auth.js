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

// Middleware phân quyền Quản trị viên (Admin)
async function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập trước khi thực hiện.' });
  }

  try {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', req.user.id)
      .maybeSingle();

    if (error || !profile || profile.role !== 'admin') {
      return res.status(403).json({ error: 'Quyền truy cập bị từ chối: Yêu cầu vai trò Quản trị viên (Admin).' });
    }

    req.userRole = profile.role;
    next();
  } catch (err) {
    console.error('Lỗi kiểm tra quyền admin:', err);
    return res.status(500).json({ error: 'Lỗi máy chủ khi kiểm tra quyền hạn.' });
  }
}

module.exports = {
  authenticateToken,
  optionalAuth,
  requireAdmin,
};
