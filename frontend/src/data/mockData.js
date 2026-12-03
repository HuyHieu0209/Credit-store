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

export const formatNumber = (value) => Number(value || 0).toLocaleString('vi-VN')
export const formatVND = (value) => `${formatNumber(value)}₫`

export const SEPAY_BANK_INFO = {
  bankName: 'MB Bank (Ngân hàng TMCP Quân Đội)',
  bankShort: 'MB Bank',
  bankBin: '970422',
  accountNumber: '098765432100',
  accountHolder: 'CONG TY TNHH CREDITHUB VIET NAM',
  branch: 'Chi nhánh TP. Hồ Chí Minh',
}

export const formatDateTime = (value) => new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(value))
