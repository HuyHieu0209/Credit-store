import './StatusBadge.css'

const STATUS = {
  pending: ['Chờ thanh toán', 'pending'], paid: ['Đã thanh toán', 'paid'],
  failed: ['Thất bại', 'failed'], expired: ['Hết hạn', 'expired'],
  credit_in: ['Cộng credit', 'paid'], credit_out: ['Trừ credit', 'expired'],
  user: ['Người dùng', 'expired'], admin: ['Quản trị viên', 'paid'],
  active: ['Đang mở bán', 'paid'], inactive: ['Đang tạm ẩn', 'expired'],
}

export function StatusBadge({ status, className = '' }) {
  const [label, variant] = STATUS[status] || [status || 'Không xác định', 'expired']
  return <span className={`status-badge status-${variant} ${className}`}><i aria-hidden="true"/>{label}</span>
}
