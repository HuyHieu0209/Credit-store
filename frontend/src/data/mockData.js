export const SCREENS_META = [
  { id: 'storefront', number: 1, cluster: 'guest', label: 'Cửa hàng gói credit', shortLabel: 'Cửa hàng' },
  { id: 'login', number: 2, cluster: 'guest', label: 'Đăng nhập', shortLabel: 'Đăng nhập' },
  { id: 'register', number: 3, cluster: 'guest', label: 'Đăng ký', shortLabel: 'Đăng ký' },
  { id: 'checkout', number: 4, cluster: 'guest', label: 'Chi tiết gói & Mua', shortLabel: 'Xác nhận mua' },
  { id: 'user-dashboard', number: 5, cluster: 'user', label: 'Tổng quan User', shortLabel: 'Tổng quan' },
  { id: 'sepay-qr', number: 6, cluster: 'user', label: 'Thanh toán QR SePay', shortLabel: 'QR SePay' },
  { id: 'user-orders', number: 7, cluster: 'user', label: 'Lịch sử đơn hàng', shortLabel: 'Đơn hàng' },
  { id: 'user-transactions', number: 8, cluster: 'user', label: 'Biến động credit', shortLabel: 'Sổ cái credit' },
  { id: 'user-profile', number: 9, cluster: 'user', label: 'Hồ sơ cá nhân', shortLabel: 'Hồ sơ' },
  { id: 'admin-dashboard', number: 10, cluster: 'admin', label: 'Tổng quan Admin', shortLabel: 'Tổng quan' },
  { id: 'admin-packages', number: 11, cluster: 'admin', label: 'Quản lý gói credit', shortLabel: 'Gói credit' },
  { id: 'admin-orders', number: 12, cluster: 'admin', label: 'Đơn hàng & Đối soát', shortLabel: 'Đối soát đơn' },
  { id: 'admin-users', number: 13, cluster: 'admin', label: 'Người dùng & Credit', shortLabel: 'Người dùng' },
]

export const INITIAL_PROFILES = [
  { id: 'usr-001', full_name: 'Nguyễn Minh Quân', email: 'minhquan.nguyen@techviet.vn', role: 'user', credit_balance: 1450, created_at: '2026-10-12T08:30:00Z' },
  { id: 'usr-002', full_name: 'Trần Thị Thu Hà', email: 'thuha.tran@growthlab.vn', role: 'user', credit_balance: 4200, created_at: '2026-10-18T14:15:00Z' },
  { id: 'usr-003', full_name: 'Lê Hoàng Nam', email: 'hoangnam@studio360.io', role: 'user', credit_balance: 320, created_at: '2026-11-02T09:45:00Z' },
  { id: 'usr-004', full_name: 'Phạm Ngọc Lan', email: 'ngoclan.pham@saigonmedia.vn', role: 'user', credit_balance: 8900, created_at: '2026-11-08T16:20:00Z' },
  { id: 'usr-admin', full_name: 'Đặng Quốc Bảo', email: 'admin@credithub.vn', role: 'admin', credit_balance: 25000, created_at: '2026-09-01T08:00:00Z' },
]

export const INITIAL_PACKAGES = [
  {
    id: 'pkg-starter', name: 'Gói Khởi Đầu', slug: 'goi-khoi-dau',
    target_audience: 'Dành cho cá nhân trải nghiệm nhanh', credits: 500,
    price_vnd: 100000, is_popular: false, is_active: true, sort_order: 1,
    features: ['Cộng ngay 500 Credits vào ví sau khi chuyển khoản', 'Không giới hạn thời gian sử dụng số dư', 'Xuất biên lai điện tử qua email', 'Hỗ trợ đối soát giao dịch SePay 24/7'],
  },
  {
    id: 'pkg-standard', name: 'Gói Tiêu Chuẩn', slug: 'goi-tieu-chuan',
    target_audience: 'Phù hợp cho người dùng thường xuyên', credits: 1500,
    price_vnd: 270000, is_popular: false, is_active: true, sort_order: 2,
    features: ['Tiết kiệm 10% so với Gói Khởi Đầu', 'Tặng 1.500 Credits sử dụng mọi tính năng', 'Tốc độ xử lý ưu tiên trong giờ cao điểm', 'Lưu trữ lịch sử giao dịch trọn đời'],
  },
  {
    id: 'pkg-pro', name: 'Gói Chuyên Nghiệp', slug: 'goi-chuyen-nghiep',
    target_audience: 'Tối ưu chi phí cho đội nhóm & freelancer', credits: 5000,
    price_vnd: 790000, is_popular: true, is_active: true, sort_order: 3,
    features: ['Tiết kiệm 21% đơn giá mỗi credit (158đ/credit)', '5.000 Credits cộng tự động trong 5 giây', 'Hỗ trợ kỹ thuật ưu tiên qua Zalo & Email', 'Xuất hóa đơn VAT theo thông tin doanh nghiệp'],
  },
  {
    id: 'pkg-enterprise', name: 'Gói Doanh Nghiệp', slug: 'goi-doanh-nghiep',
    target_audience: 'Sản lượng lớn cho vận hành doanh nghiệp', credits: 15000,
    price_vnd: 2100000, is_popular: false, is_active: true, sort_order: 4,
    features: ['Đơn giá tốt nhất chỉ 140đ / credit', '15.000 Credits sẵn sàng cho toàn bộ hệ thống', 'Hỗ trợ đối soát nhanh và cấp hạn mức riêng', 'Hợp đồng & hóa đơn VAT đầy đủ trong ngày'],
  },
]

export const formatNumber = (value) => Number(value || 0).toLocaleString('vi-VN')
export const formatVND = (value) => `${formatNumber(value)}₫`
