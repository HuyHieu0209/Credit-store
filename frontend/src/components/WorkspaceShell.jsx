import './WorkspaceShell.css'

const ADMIN_LINKS = [
  ['admin-dashboard', '▦', 'Dashboard'],
  ['admin-packages', '◇', 'Quản lý gói credit'],
  ['admin-orders', '▤', 'Giao dịch & doanh thu'],
  ['admin-users', '♙', 'Quản lý người dùng'],
]
const USER_LINKS = [
  ['user-dashboard', '▦', 'Tổng quan'], ['sepay-qr', '▣', 'Thanh toán QR'],
  ['user-orders', '▤', 'Đơn hàng'], ['user-transactions', '↕', 'Sổ cái credit'], ['user-profile', '♙', 'Hồ sơ'],
]

export function WorkspaceShell({ mode = 'admin', activeScreen, currentUser, onNavigate, onLogout, children }) {
  const links = mode === 'admin' ? ADMIN_LINKS : USER_LINKS
  const titles = Object.fromEntries(links.map(([id, , label]) => [id, label]))
  return <div className="workspace-shell">
    <aside className="workspace-sidebar">
      <button className="workspace-brand" type="button" onClick={() => onNavigate('storefront')}><span>C</span> CreditHub</button>
      <p className="workspace-section-label">{mode === 'admin' ? 'KHU VỰC QUẢN TRỊ' : 'TÀI KHOẢN'}</p>
      <nav>{links.map(([id, icon, label]) => <button key={id} type="button" className={activeScreen === id ? 'active' : ''} onClick={() => onNavigate(id)}><span>{icon}</span>{label}</button>)}</nav>
      <div className="workspace-account"><strong>{currentUser?.full_name || currentUser?.email}</strong><small>{currentUser?.email}</small><button type="button" onClick={onLogout}>Đăng xuất</button></div>
    </aside>
    <div className="workspace-main"><header className="workspace-header"><div><small>{mode === 'admin' ? 'Quản trị' : 'Tài khoản'} /</small><h1>{titles[activeScreen] || 'Tổng quan'}</h1></div>{mode === 'admin' && <button type="button" onClick={() => onNavigate('admin-orders')}>Đối soát đơn hàng →</button>}</header><main className="workspace-content">{children}</main></div>
  </div>
}
