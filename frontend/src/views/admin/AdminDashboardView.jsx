import { formatDateTime, formatNumber, formatVND } from '../../data/mockData.js'
import { StatusBadge } from '../../components/StatusBadge.jsx'
import './AdminViews.css'

export function AdminDashboardView({ profiles, orders, transactions, onNavigate }) {
  const paid = orders.filter((order) => order.status === 'paid')
  const pending = orders.filter((order) => order.status === 'pending')
  const revenue = paid.reduce((sum, order) => sum + Number(order.amount_vnd || order.amount || 0), 0)
  const credits = transactions.filter((txn) => txn.type === 'credit_in').reduce((sum, txn) => sum + Number(txn.amount || 0), 0)
  const kpis = [
    ['Doanh thu đã thanh toán', formatVND(revenue), `${paid.length} đơn đã thanh toán`, '₫'],
    ['Tổng credit đã cấp', formatNumber(credits), 'Từ các giao dịch đã ghi sổ', '◈'],
    ['Đơn chờ / thành công', `${pending.length} / ${paid.length}`, `${orders.length} đơn trên hệ thống`, '▤'],
    ['Tổng người dùng', formatNumber(profiles.length), 'Hồ sơ trong hệ thống', '♙'],
  ]
  return <div className="admin-view-stack"><div className="admin-kpi-grid">{kpis.map(([label,value,caption,icon])=><article className="admin-kpi" key={label}><div><span>{label}</span><b>{icon}</b></div><strong>{value}</strong><small>{caption}</small></article>)}</div>
    <section className="admin-panel"><header><div><h2>Hoạt động đơn hàng gần đây</h2><p>Đơn mới nhất trên hệ thống</p></div><button type="button" onClick={()=>onNavigate('admin-orders')}>Quản lý đơn →</button></header>
      {orders.length ? <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Gói</th><th>Số tiền</th><th>Trạng thái</th><th>Ngày tạo</th></tr></thead><tbody>{orders.slice(0,8).map((order)=><tr key={order.id}><td>{order.order_code}</td><td>{order.user_name}<small>{order.user_email}</small></td><td>{order.package_name}<small>+{formatNumber(order.credits_amount)} credit</small></td><td>{formatVND(order.amount_vnd)}</td><td><StatusBadge status={order.status}/></td><td>{formatDateTime(order.created_at)}</td></tr>)}</tbody></table></div> : <div className="admin-empty">Chưa có đơn hàng nào.</div>}
    </section></div>
}
