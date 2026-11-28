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
