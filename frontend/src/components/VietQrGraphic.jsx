import { useMemo } from 'react'
import './VietQrGraphic.css'

export function VietQrGraphic({ orderCode, amountVnd, isPaid = false }) {
  const size = 25
  const matrix = useMemo(() => {
    const grid = Array.from({ length: size }, () => Array(size).fill(false))
    const finder = (r0, c0) => {
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
        grid[r0 + r][c0 + c] = r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0)
    let hash = 2166136261
    for (const char of `${orderCode}:${amountVnd}:CREDITHUB`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      const reserved = (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8) || r === 6 || c === 6
      if (!reserved) { hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619); grid[r][c] = Math.abs(hash) % 100 < 48 }
    }
    return grid
  }, [orderCode, amountVnd])

  return <section className="vietqr-card"><div className="vietqr-heading"><strong>VietQR · SePay</strong><span>MB Bank</span></div><div className={`vietqr-image ${isPaid ? 'vietqr-paid' : ''}`}><svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Mã minh họa cho đơn ${orderCode}`}><rect width={size} height={size} fill="white"/>{matrix.flatMap((row, r) => row.map((filled, c) => filled ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#15223a"/> : null))}</svg>{isPaid && <span>Đã thanh toán</span>}</div><p>Mã QR minh họa theo mã đơn và số tiền. Chưa dùng để chuyển khoản thật.</p></section>
}
