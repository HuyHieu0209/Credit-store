import { formatDateTime, formatNumber } from '../../data/mockData.js'
import { StatusBadge } from '../../components/StatusBadge.jsx'
import './UserViews.css'

export function UserDashboardView({ currentUser, orders, transactions, onNavigate, onResumeOrderPayment }) {
  const userOrders = orders.filter((order) => order.user_id === currentUser.id)
  const completed = userOrders.filter((order) => order.status === 'paid')
  const recent = transactions.filter((txn) => txn.user_id === currentUser.id).slice(0, 5)
  const bought = completed.reduce((sum, order) => sum + Number(order.credits_amount ?? order.credits_granted ?? 0), 0)
  const pending = userOrders.find((order) => order.status === 'pending')

  return <div className="user-view-stack">
    {pending && <section className="user-pending-card"><div><strong>Đơn {pending.order_code} đang chờ thanh toán</strong><p>{pending.package_name} · {Number(pending.amount_vnd ?? pending.amount ?? 0).toLocaleString('vi-VN')}₫</p></div><button type="button" onClick={() => onResumeOrderPayment(pending.id)}>Tiếp tục thanh toán →</button></section>}
    <div className="user-kpi-grid"><article><span>Số dư credit</span><strong>{formatNumber(currentUser.credit_balance || 0)}</strong><small>Credits khả dụng</small></article><article><span>Tổng credit đã mua</span><strong>{formatNumber(bought)}</strong><small>Từ các đơn đã hoàn tất</small></article><article><span>Đơn hoàn tất</span><strong>{completed.length}</strong><small>Trên {userOrders.length} đơn đã tạo</small></article></div>
    <div className="user-quick-actions"><button type="button" onClick={() => onNavigate('storefront')}>＋ Nạp thêm credit</button><button type="button" onClick={() => onNavigate('user-orders')}>Lịch sử đơn hàng</button><button type="button" onClick={() => onNavigate('user-transactions')}>Sổ cái credit</button></div>
    <section className="user-table-panel"><header><div><h2>Biến động gần đây</h2><p>5 giao dịch mới nhất</p></div><button type="button" onClick={() => onNavigate('user-transactions')}>Xem tất cả</button></header>{recent.length ? <div className="user-table-scroll"><table className="user-table"><thead><tr><th>Thời gian</th><th>Loại</th><th>Nội dung</th><th>Biến động</th><th>Số dư sau</th></tr></thead><tbody>{recent.map((txn) => <tr key={txn.id}><td>{formatDateTime(txn.created_at)}</td><td><StatusBadge status={txn.type}/></td><td>{txn.description}</td><td className={txn.type === 'credit_in' ? 'amount-in' : ''}>{txn.type === 'credit_in' ? '+' : '-'}{formatNumber(txn.amount)}</td><td>{formatNumber(txn.balance_after)}</td></tr>)}</tbody></table></div> : <div className="user-empty">Chưa có biến động credit. Giao dịch sẽ xuất hiện tại đây.</div>}</section>
  </div>
}
