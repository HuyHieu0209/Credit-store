import { useState } from 'react'
import { formatNumber, formatVND } from '../../data/mockData.js'
import './PackageCheckoutView.css'

export function PackageCheckoutView({ packages, selectedPackageId, currentUser, onChangeSelectedPackage, onCreateOrder, onNavigate }) {
  const activePackages = packages.filter((item) => item.is_active).sort((a, b) => a.sort_order - b.sort_order)
  const selectedPackage = activePackages.find((item) => item.id === selectedPackageId) || activePackages[0]
  const [quantity, setQuantity] = useState(1)
  const [buyerName, setBuyerName] = useState(currentUser?.full_name || '')
  const [buyerEmail, setBuyerEmail] = useState(currentUser?.email || '')

  if (!selectedPackage) return <main className="checkout-page"><p>Hiện chưa có gói credit khả dụng.</p><button className="store-secondary-button" onClick={() => onNavigate('storefront')}>Quay lại cửa hàng</button></main>

  const totalCredits = selectedPackage.credits * quantity
  const totalPrice = selectedPackage.price_vnd * quantity
  const unitPrice = Math.round(selectedPackage.price_vnd / selectedPackage.credits)

  const handleSubmit = (event) => {
    event.preventDefault()
    onCreateOrder(selectedPackage.id, quantity, buyerName.trim(), buyerEmail.trim())
  }

  return <main className="checkout-page">
    <button className="checkout-back" type="button" onClick={() => onNavigate('storefront')}><span aria-hidden="true">←</span> Quay lại cửa hàng</button>
    <header className="checkout-heading"><p className="store-eyebrow">XÁC NHẬN ĐƠN HÀNG</p><h1>Chi tiết gói credit</h1><p>Chọn số lượng và kiểm tra thông tin trước khi tạo đơn.</p></header>
    <form className="checkout-layout" onSubmit={handleSubmit}>
      <div className="checkout-main-column">
        <section className="checkout-panel">
          <div className="checkout-panel-heading"><div><span className="checkout-step">01</span><h2>Chọn gói credit</h2></div></div>
          <div className="checkout-package-options">{activePackages.map((pkg) => <button key={pkg.id} type="button" className={`checkout-package-option ${pkg.id === selectedPackage.id ? 'selected' : ''}`} onClick={() => onChangeSelectedPackage(pkg.id)}><span><strong>{pkg.name}</strong><small>{formatNumber(pkg.credits)} credits</small></span><b>{formatVND(pkg.price_vnd)}</b></button>)}</div>
          <div className="checkout-selected-details"><div><h3>{selectedPackage.name}</h3><p>{formatNumber(unitPrice)}₫ / credit · {formatNumber(selectedPackage.credits)} credits mỗi gói</p></div><div className="quantity-control"><span>Số lượng</span><div><button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button><strong>{quantity}</strong><button type="button" aria-label="Tăng số lượng" disabled={quantity >= 20} onClick={() => setQuantity((value) => Math.min(20, value + 1))}>+</button></div></div></div>
          <ul className="checkout-features">{selectedPackage.features.map((feature) => <li key={feature}><span aria-hidden="true">✓</span>{feature}</li>)}</ul>
        </section>
        <section className="checkout-panel">
          <div className="checkout-panel-heading"><div><span className="checkout-step">02</span><h2>Thông tin người mua</h2></div><span className="checkout-account-note">Credit cộng vào tài khoản đang đăng nhập</span></div>
          <div className="checkout-buyer-fields"><label>Họ và tên<input required maxLength={100} value={buyerName} onChange={(event) => setBuyerName(event.target.value)} autoComplete="name"/></label><label>Email nhận thông tin đơn hàng<input required type="email" value={buyerEmail} onChange={(event) => setBuyerEmail(event.target.value)} autoComplete="email"/></label></div>
        </section>
      </div>
      <aside className="checkout-summary"><p className="store-eyebrow">TÓM TẮT</p><h2>Đơn hàng của bạn</h2><div className="summary-line"><span>Gói</span><strong>{selectedPackage.name}</strong></div><div className="summary-line"><span>Số lượng</span><strong>{quantity} gói</strong></div><div className="summary-line"><span>Tổng credit</span><strong className="summary-credit">{formatNumber(totalCredits)} credits</strong></div><div className="summary-line"><span>Phương thức</span><strong>SePay</strong></div><div className="summary-total"><span>Tổng thanh toán</span><strong>{formatVND(totalPrice)}</strong></div><button className="package-buy package-buy-featured summary-submit" type="submit">Tạo đơn & Thanh toán SePay <span aria-hidden="true">→</span></button><p className="checkout-disclaimer">Bước này tạo thông tin đơn hàng. Thanh toán SePay sẽ được nối ở luồng tiếp theo.</p></aside>
    </form>
  </main>
}
