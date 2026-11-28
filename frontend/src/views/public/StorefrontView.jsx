import { formatNumber, formatVND } from '../../data/mockData.js'
import './StorefrontView.css'

export function StorefrontView({ packages, currentUser, onSelectPackage, onNavigate, onLogout }) {
  const activePackages = packages.filter((item) => item.is_active).sort((a, b) => a.sort_order - b.sort_order)

  return (
    <main className="storefront-page">
      <header className="storefront-nav">
        <button className="store-brand" type="button" onClick={() => onNavigate('storefront')}><span className="brand-mark">C</span><span>CreditHub</span></button>
        <nav className="store-nav-actions" aria-label="Điều hướng">
          {currentUser ? <><span className="store-user">{currentUser.full_name || currentUser.email}</span><button className="nav-link-button" type="button" onClick={() => onNavigate(currentUser.role === 'admin' ? 'admin-dashboard' : 'user-dashboard')}>Tài khoản</button><button className="nav-link-button" type="button" onClick={onLogout}>Đăng xuất</button></> : <><button className="nav-link-button" type="button" onClick={() => onNavigate('login')}>Đăng nhập</button><button className="nav-register-button" type="button" onClick={() => onNavigate('register')}>Tạo tài khoản</button></>}
        </nav>
      </header>

      <section className="store-hero">
        <div className="store-hero-content">
          <p className="store-eyebrow">CỔNG NẠP CREDIT · THANH TOÁN QUA SEPAY</p>
          <h1>Nạp credit linh hoạt,<br/><span>chọn gói phù hợp với bạn.</span></h1>
          <p className="store-lede">Chọn gói credit theo nhu cầu. Giá rõ ràng, quyền lợi minh bạch, thuận tiện theo dõi đơn hàng và thanh toán.</p>
          <div className="store-hero-actions"><a className="store-primary-link" href="#bang-gia">Xem các gói <span aria-hidden="true">↓</span></a><button className="store-secondary-button" type="button" onClick={() => onNavigate(currentUser ? (currentUser.role === 'admin' ? 'admin-dashboard' : 'user-dashboard') : 'login')}>{currentUser ? 'Tài khoản của tôi' : 'Đăng nhập'}</button></div>
        </div>
        <div className="store-steps">
          <article><span>01</span><div><strong>Chọn gói credit</strong><p>Xem giá và quyền lợi trước khi mua.</p></div></article>
          <article><span>02</span><div><strong>Tạo đơn hàng</strong><p>Kiểm tra số lượng và tổng thanh toán.</p></div></article>
          <article><span>03</span><div><strong>Thanh toán SePay</strong><p>Tiếp tục tới bước thanh toán đơn hàng.</p></div></article>
        </div>
      </section>

      <section id="bang-gia" className="store-pricing">
        <div className="store-section-heading"><div><p className="store-eyebrow">BẢNG GIÁ</p><h2>Chọn gói credit</h2><p>Gói lớn hơn có đơn giá trên mỗi credit tốt hơn.</p></div><span className="store-price-note">Giá niêm yết bằng VND</span></div>
        <div className="package-grid">
          {activePackages.map((pkg) => {
            const unitPrice = Math.round(pkg.price_vnd / pkg.credits)
            return <article key={pkg.id} className={`package-card ${pkg.is_popular ? 'package-card-featured' : ''}`}>
              <div className="package-card-top"><span className="package-type">{pkg.is_popular ? 'ĐƯỢC ƯA CHUỘNG' : 'GÓI CREDIT'}</span>{pkg.is_popular && <span className="popular-pill">Phổ biến</span>}</div>
              <h3>{pkg.name}</h3><p className="package-audience">{pkg.target_audience}</p>
              <div className="package-price">{formatVND(pkg.price_vnd)}</div>
              <div className="package-credit-row"><strong>{formatNumber(pkg.credits)} credits</strong><span>{formatNumber(unitPrice)}₫ / credit</span></div>
              <ul className="package-features">{pkg.features.map((feature) => <li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}</ul>
              <button className={pkg.is_popular ? 'package-buy package-buy-featured' : 'package-buy'} type="button" onClick={() => onSelectPackage(pkg.id)}>Mua ngay <span aria-hidden="true">→</span></button>
            </article>
          })}
        </div>
        {!activePackages.length && <div className="store-empty">Hiện chưa có gói credit nào được mở bán.</div>}
      </section>
      <footer className="store-footer">© 2026 CreditHub <span>·</span> Giá và quyền lợi gói credit</footer>
    </main>
  )
}
