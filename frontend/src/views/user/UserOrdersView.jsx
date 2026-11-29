import { useMemo, useState } from 'react'
import { formatDateTime, formatNumber, formatVND } from '../../data/mockData.js'
import { StatusBadge } from '../../components/StatusBadge.jsx'
import './UserViews.css'

const FILTERS = [['all','Tất cả'],['pending','Chờ thanh toán'],['paid','Đã thanh toán'],['expired','Hết hạn'],['failed','Thất bại']]

export function UserOrdersView({ currentUser, orders, onResumePayment, onNavigate }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const visible = useMemo(() => orders.filter((order) => order.user_id === currentUser.id && (filter === 'all' || order.status === filter) && (!query.trim() || `${order.order_code} ${order.package_name}`.toLowerCase().includes(query.trim().toLowerCase()))), [orders, currentUser.id, filter, query])
  return <section className="user-table-panel"><header><div><h2>Lịch sử đơn hàng</h2><p>Tìm kiếm đơn theo mã hoặc tên gói, lọc theo trạng thái.</p></div><button type="button" onClick={() => onNavigate('storefront')}>Mua gói credit</button></header><div className="user-filters"><div>{FILTERS.map(([id,label]) => <button key={id} type="button" className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>{label}</button>)}</div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm mã đơn hoặc tên gói"/></div>{visible.length ? <div className="user-table-scroll"><table className="user-table"><thead><tr><th>Mã đơn</th><th>Gói</th><th>Credit</th><th>Số tiền</th><th>Trạng thái</th><th>Ngày tạo</th><th/></tr></thead><tbody>{visible.map((order) => <tr key={order.id}><td>{order.order_code}</td><td>{order.package_name}{order.quantity > 1 ? ` ×${order.quantity}` : ''}</td><td>+{formatNumber(order.credits_amount ?? order.credits_granted)}</td><td>{formatVND(order.amount_vnd ?? order.amount)}</td><td><StatusBadge status={order.status}/></td><td>{formatDateTime(order.created_at)}</td><td>{order.status === 'pending' ? <button className="table-action" type="button" onClick={() => onResumePayment(order.id)}>Thanh toán QR</button> : '—'}</td></tr>)}</tbody></table></div> : <div className="user-empty">Không tìm thấy đơn hàng nào với bộ lọc này.</div>}</section>
}
