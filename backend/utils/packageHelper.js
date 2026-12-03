// Chuẩn hóa dữ liệu gói credit tương thích với giao diện Storefront & Checkout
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
    is_popular: pkg.is_popular ?? pkg.credits === 5000,
    is_active: pkg.is_active ?? true,
    sort_order: pkg.sort_order ?? pkg.price,
    features: Array.isArray(pkg.features) && pkg.features.length ? pkg.features : defaultFeatures,
    created_at: pkg.created_at,
  };
}

module.exports = {
  normalizePackage,
};
