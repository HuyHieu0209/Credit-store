const { supabaseAdmin } = require('../config/supabase');

async function requireAdmin(req, res, next) {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', req.user.id)
      .maybeSingle();
    if (error) return res.status(500).json({ error: 'Không thể xác minh quyền quản trị.' });
    if (profile?.role !== 'admin') return res.status(403).json({ error: 'Chỉ tài khoản quản trị mới được phép thao tác.' });
    return next();
  } catch (err) {
    return res.status(500).json({ error: 'Lỗi khi xác minh quyền quản trị.' });
  }
}

module.exports = { requireAdmin };
