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

export const SEPAY_BANK_INFO = {
  bankName: 'MB Bank (Ngân hàng TMCP Quân Đội)',
  bankShort: 'MB Bank',
  bankBin: '970422',
  accountNumber: '098765432100',
  accountHolder: 'CONG TY TNHH CREDITHUB VIET NAM',
  branch: 'Chi nhánh TP. Hồ Chí Minh',
}

// Dữ liệu minh họa từ prototype ZIP. ID người dùng không khớp với Supabase Auth.
export const INITIAL_ORDERS = [
  { id: 'ord-101', order_code: 'DH26112801', user_id: 'usr-001', user_name: 'Nguyễn Minh Quân', user_email: 'minhquan.nguyen@techviet.vn', package_id: 'pkg-standard', package_name: 'Gói Tiêu Chuẩn', quantity: 1, credits_amount: 1500, amount_vnd: 270000, status: 'pending', payment_method: 'SePay', transfer_content: 'SEVQR DH26112801', created_at: '2026-11-28T07:42:00Z' },
  { id: 'ord-102', order_code: 'DH26112504', user_id: 'usr-001', user_name: 'Nguyễn Minh Quân', user_email: 'minhquan.nguyen@techviet.vn', package_id: 'pkg-standard', package_name: 'Gói Tiêu Chuẩn', quantity: 1, credits_amount: 1500, amount_vnd: 270000, status: 'paid', payment_method: 'SePay', transfer_content: 'SEVQR DH26112504', created_at: '2026-11-25T10:12:00Z', paid_at: '2026-11-25T10:13:18Z' },
  { id: 'ord-103', order_code: 'DH26112209', user_id: 'usr-002', user_name: 'Trần Thị Thu Hà', user_email: 'thuha.tran@growthlab.vn', package_id: 'pkg-pro', package_name: 'Gói Chuyên Nghiệp', quantity: 1, credits_amount: 5000, amount_vnd: 790000, status: 'paid', payment_method: 'SePay', transfer_content: 'SEVQR DH26112209', created_at: '2026-11-22T15:05:00Z', paid_at: '2026-11-22T15:06:10Z' },
  { id: 'ord-104', order_code: 'DH26111912', user_id: 'usr-001', user_name: 'Nguyễn Minh Quân', user_email: 'minhquan.nguyen@techviet.vn', package_id: 'pkg-starter', package_name: 'Gói Khởi Đầu', quantity: 1, credits_amount: 500, amount_vnd: 100000, status: 'paid', payment_method: 'SePay', transfer_content: 'SEVQR DH26111912', created_at: '2026-11-19T09:20:00Z', paid_at: '2026-11-19T09:21:04Z' },
  { id: 'ord-105', order_code: 'DH26111507', user_id: 'usr-001', user_name: 'Nguyễn Minh Quân', user_email: 'minhquan.nguyen@techviet.vn', package_id: 'pkg-pro', package_name: 'Gói Chuyên Nghiệp', quantity: 1, credits_amount: 5000, amount_vnd: 790000, status: 'expired', payment_method: 'SePay', transfer_content: 'SEVQR DH26111507', created_at: '2026-11-15T18:30:00Z' },
]

export const INITIAL_TRANSACTIONS = [
  { id: 'txn-505', user_id: 'usr-001', user_name: 'Nguyễn Minh Quân', type: 'credit_out', amount: 250, balance_before: 1700, balance_after: 1450, description: 'Sử dụng dịch vụ xử lý batch API #B-904', created_at: '2026-11-27T16:40:00Z' },
  { id: 'txn-504', user_id: 'usr-001', user_name: 'Nguyễn Minh Quân', type: 'credit_out', amount: 150, balance_before: 1850, balance_after: 1700, description: 'Xuất báo cáo phân tích dữ liệu tháng 11', created_at: '2026-11-26T11:20:00Z' },
  { id: 'txn-503', user_id: 'usr-001', user_name: 'Nguyễn Minh Quân', order_id: 'ord-102', order_code: 'DH26112504', type: 'credit_in', amount: 1500, balance_before: 350, balance_after: 1850, description: 'Nạp thành công Gói Tiêu Chuẩn qua SePay (DH26112504)', created_at: '2026-11-25T10:13:18Z' },
  { id: 'txn-499', user_id: 'usr-002', user_name: 'Trần Thị Thu Hà', order_id: 'ord-103', order_code: 'DH26112209', type: 'credit_in', amount: 5000, balance_before: 0, balance_after: 5000, description: 'Nạp thành công Gói Chuyên Nghiệp qua SePay (DH26112209)', created_at: '2026-11-22T15:06:10Z' },
]

export const formatDateTime = (value) => new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(value))
