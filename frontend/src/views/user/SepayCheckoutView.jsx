import { useEffect, useState } from 'react'
import { EmptyState } from '../../components/StateFeedback.jsx'
import { StatusBadge } from '../../components/StatusBadge.jsx'
import { VietQrGraphic } from '../../components/VietQrGraphic.jsx'
import { SEPAY_BANK_INFO, formatDateTime, formatNumber, formatVND } from '../../data/mockData.js'
import './SepayCheckoutView.css'

export function SepayCheckoutView({ order, onConfirmPayment, onExpireOrder, onNavigate }) {
  const [secondsLeft, setSecondsLeft] = useState(14 * 60 + 45)
  const [copied, setCopied] = useState('')
  const [checking, setChecking] = useState(false)
  const [checkError, setCheckError] = useState('')
  const amount = Number(order?.amount_vnd ?? order?.amount ?? 0)
  const credits = Number(order?.credits_amount ?? order?.credits_granted ?? 0)

  useEffect(() => {
    setSecondsLeft(14 * 60 + 45)
    if (!order || order.status !== 'pending') return undefined
    const timer = window.setInterval(() => setSecondsLeft((left) => Math.max(0, left - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [order?.id, order?.status])

  useEffect(() => {
    if (order?.status === 'pending' && secondsLeft === 0) onExpireOrder?.(order.id)
  }, [secondsLeft, order?.id, order?.status, onExpireOrder])

  if (!order) return <EmptyState title="Chưa có đơn cần thanh toán" description="Chọn một gói credit để tạo đơn SePay." actionLabel="Chọn gói credit" onAction={() => onNavigate('storefront')} />

  const time = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`
  const rows = [
    ['Ngân hàng', SEPAY_BANK_INFO.bankName, SEPAY_BANK_INFO.bankShort],
    ['Số tài khoản', SEPAY_BANK_INFO.accountNumber, SEPAY_BANK_INFO.accountNumber],
    ['Chủ tài khoản', SEPAY_BANK_INFO.accountHolder, SEPAY_BANK_INFO.accountHolder],
    ['Số tiền', formatVND(amount), String(amount)],
    ['Nội dung chuyển khoản', order.transfer_content || `SEVQR ${order.order_code}`, order.transfer_content || `SEVQR ${order.order_code}`],
  ]

  const copyValue = async (label, value) => {
    try { await navigator.clipboard.writeText(value) } catch { /* Clipboard may be unavailable on local HTTP. */ }
    setCopied(label)
    window.setTimeout(() => setCopied((current) => current === label ? '' : current), 1800)
  }

  const simulateCheck = () => {
    setCheckError('')
    setChecking(true)
    window.setTimeout(async () => {
      const result = await onConfirmPayment(order.id)
      setChecking(false)
      if (result?.error) setCheckError(result.error)
    }, 450)
  }

  return <main className="sepay-page">
    <header className="sepay-order-header"><div><div className="sepay-title-row"><p className="store-eyebrow">THANH TOÁN ĐƠN HÀNG</p><StatusBadge status={order.status}/></div><h1>{order.order_code}</h1><p>{order.package_name} · {formatNumber(credits)} credits · người nhận {order.user_name || order.buyer_name}</p></div>{order.status === 'pending' && <div className="sepay-countdown"><span>Thời gian giữ mã</span><strong>{time}</strong></div>}</header>

    {order.status === 'paid' && <section className="payment-result result-paid"><div className="result-icon">✓</div><div><h2>Đã thanh toán và cộng credit</h2><p>Đơn hàng được đánh dấu hoàn tất trong chế độ mô phỏng. Biên nhận bên dưới ghi lại số tiền và thời gian.</p></div><button type="button" onClick={() => onNavigate('user-transactions')}>Xem sổ cái</button></section>}
    {(order.status === 'expired' || order.status === 'failed') && <section className="payment-result result-failed"><div className="result-icon">!</div><div><h2>{order.status === 'expired' ? 'Đơn đã hết hạn' : 'Thanh toán thất bại'}</h2><p>Bạn có thể quay lại cửa hàng để tạo đơn mới.</p></div><button type="button" onClick={() => onNavigate('storefront')}>Tạo đơn mới</button></section>}

    <div className="sepay-columns"><section className="sepay-panel sepay-qr-panel"><VietQrGraphic orderCode={order.order_code} amountVnd={amount} isPaid={order.status === 'paid'}/></section><section className="sepay-panel sepay-info-panel"><header><h2>Thông tin chuyển khoản</h2><p>Đối chiếu đúng số tiền và nội dung trước khi chuyển.</p></header><div className="bank-info-list">{rows.map(([label, value, copy]) => <div className="bank-info-row" key={label}><div><small>{label}</small><strong>{value}</strong></div>{order.status === 'pending' && <button type="button" onClick={() => copyValue(label, copy)}>{copied === label ? 'Đã chép ✓' : 'Sao chép'}</button>}</div>)}</div>

      {order.status === 'pending' && <div className="sepay-demo-controls"><button type="button" disabled={checking} onClick={simulateCheck}>{checking ? 'Đang kiểm tra…' : 'Kiểm tra thanh toán'}</button><button type="button" className="expire-demo-button" onClick={() => onExpireOrder(order.id)}>Đánh dấu hết hạn</button>{checkError && <p role="alert">{checkError}</p>}<p>Trạng thái chỉ được chuyển sang đã thanh toán sau khi quản trị viên đối soát giao dịch. QR trên màn hình hiện là hình minh họa; chưa kết nối xác nhận SePay thật.</p></div>}
      {order.status === 'paid' && <div className="receipt-box"><h3>Biên nhận</h3><div><span>Mã đơn</span><strong>{order.order_code}</strong></div><div><span>Gói credit</span><strong>{order.package_name}</strong></div><div><span>Số tiền</span><strong>{formatVND(amount)}</strong></div><div><span>Thời gian cập nhật</span><strong>{formatDateTime(order.paid_at || new Date().toISOString())}</strong></div><div><span>Trạng thái</span><StatusBadge status="paid"/></div></div>}
    </section></div>
  </main>
}
