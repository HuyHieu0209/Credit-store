const { supabaseAdmin } = require('../config/supabase');
const { normalizePackage } = require('../utils/packageHelper');

// Lấy danh sách gói credit (Storefront)
async function getPackages(req, res) {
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
}

// Chi tiết gói credit theo ID
async function getPackageById(req, res) {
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
}

module.exports = {
  getPackages,
  getPackageById,
};
