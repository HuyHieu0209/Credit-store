import { useMemo, useState } from 'react'
import { formatDateTime, formatNumber } from '../../data/mockData.js'
import { StatusBadge } from '../../components/StatusBadge.jsx'
import './UserViews.css'

export function UserTransactionsView({ currentUser, transactions }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const visible = useMemo(() => transactions.filter((txn) => txn.user_id === currentUser.id && (filter === 'all' || txn.type === filter) && (!query.trim() || `${txn.description} ${txn.order_code || ''}`.toLowerCase().includes(query.trim().toLowerCase()))), [transactions, currentUser.id, filter, query])
  return <section className="user-table-panel"><header><div><h2>Sổ cái credit</h2><p>Ghi nhận số dư trước và sau mỗi biến động.</p></div><div className="current-balance">Số dư hiện tại <strong>{formatNumber(currentUser.credit_balance || 0)} credits</strong></div></header><div className="user-filters"><div>{[['all','Tất cả'],['credit_in','Cộng credit'],['credit_out','Trừ credit']].map(([id,label]) => <button key={id} type="button" className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>{label}</button>)}</div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm mô tả hoặc mã đơn"/></div>{visible.length ? <div className="user-table-scroll"><table className="user-table"><thead><tr><th>Thời gian</th><th>Loại</th><th>Mô tả</th><th>Thay đổi</th><th>Số dư trước</th><th>Số dư sau</th></tr></thead><tbody>{visible.map((txn) => <tr key={txn.id}><td>{formatDateTime(txn.created_at)}</td><td><StatusBadge status={txn.type}/></td><td>{txn.description}</td><td className={txn.type === 'credit_in' ? 'amount-in' : ''}>{txn.type === 'credit_in' ? '+' : '-'}{formatNumber(txn.amount)}</td><td>{formatNumber(txn.balance_before)}</td><td>{formatNumber(txn.balance_after)}</td></tr>)}</tbody></table></div> : <div className="user-empty">Chưa có giao dịch phù hợp để hiển thị.</div>}</section>
}
