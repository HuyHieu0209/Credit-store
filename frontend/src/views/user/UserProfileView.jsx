import { useEffect, useState } from 'react'
import { formatDateTime, formatNumber } from '../../data/mockData.js'
import { StatusBadge } from '../../components/StatusBadge.jsx'
import './UserViews.css'

export function UserProfileView({ currentUser, onUpdateName }) {
  const [fullName, setFullName] = useState(currentUser.full_name || '')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => setFullName(currentUser.full_name || ''), [currentUser.full_name])

  const handleSave = async (event) => {
    event.preventDefault()
    if (!fullName.trim()) return
    setSaving(true); setNotice('')
    const result = await onUpdateName(fullName.trim())
    setSaving(false)
    setNotice(result?.error ? result.error : 'Đã lưu họ tên hồ sơ.')
  }

  return <section className="profile-panel"><header><div><p className="store-eyebrow">TÀI KHOẢN</p><h2>Thông tin cá nhân</h2><p>Cập nhật tên hiển thị trên hồ sơ.</p></div><StatusBadge status={currentUser.role}/></header>{notice && <div className={notice.startsWith('Đã lưu') ? 'profile-notice success' : 'profile-notice error'}>{notice}</div>}<form onSubmit={handleSave}><label>Họ và tên<input required maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)}/></label><label>Email đăng nhập<input disabled value={currentUser.email}/></label><div className="profile-stats"><div><span>Số dư credit</span><strong>{formatNumber(currentUser.credit_balance || 0)} credits</strong></div><div><span>Ngày tạo tài khoản</span><strong>{currentUser.created_at ? formatDateTime(currentUser.created_at) : '—'}</strong></div></div><button className="table-action" type="submit" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</button></form></section>
}
