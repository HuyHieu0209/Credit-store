import { useState, useEffect } from 'react'
import { ErrorBanner } from '../../components/StateFeedback.jsx'

function Icon({ name, ...props }) {
  const paths = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    key: <><path d="m21 2-2 2m-1.5 1.5L16 7l-1.5-1.5M7 15a5 5 0 1 1 5-5c0 .7-.1 1.4-.4 2L7 16.6V19H4v-3.4l.6-.6Z"/></>,
    arrowLeft: <><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></>,
    check: <><polyline points="20 6 9 17 4 12"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>,
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  )
}

export function ForgotPasswordOtpView({ onRequestOtp, onVerifyOtp, onSuccess, onNavigate }) {
  const [step, setStep] = useState('request') // 'request' | 'verify'
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [devOtpNotice, setDevOtpNotice] = useState(null)

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  // Bước 1: Gửi mã OTP về email
  const handleRequestOtp = async (event) => {
    if (event) event.preventDefault()
    if (!email.trim() || !email.includes('@')) {
      return setError('Vui lòng nhập địa chỉ email hợp lệ.')
    }
    setError(null)
    setLoading(true)

    try {
      const result = await onRequestOtp(email.trim().toLowerCase())
      if (result?.error) {
        setError(result.error)
      } else {
        setStep('verify')
        setCountdown(60) // Đếm ngược 60s để gửi lại
        if (result?.devOtp) {
          setDevOtpNotice(result.devOtp)
        }
      }
    } catch {
      setError('Không thể gửi mã OTP lúc này. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  // Bước 2: Xác thực mã OTP
  const handleVerifyOtp = async (event) => {
    event.preventDefault()
    const cleanOtp = otp.trim()
    if (cleanOtp.length < 6) {
      return setError('Mã OTP gồm ít nhất 6 chữ số.')
    }
    setError(null)
    setLoading(true)

    try {
      const result = await onVerifyOtp(email.trim().toLowerCase(), cleanOtp)
      if (result?.error) {
        setError(result.error)
      } else {
        // Xác thực thành công -> chuyển sang màn hình 04 Đặt lại mật khẩu
        onSuccess({ email: email.trim().toLowerCase(), resetToken: result?.resetToken || cleanOtp })
      }
    } catch {
      setError('Mã OTP không hợp lệ hoặc đã hết hạn. Hãy kiểm tra lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-mark" aria-hidden="true">C</div>
        <p className="eyebrow">CREDITHUB · MÀN HÌNH 03</p>

        <header className="login-heading">
          <h1>{step === 'request' ? 'Quên mật khẩu' : 'Xác thực mã OTP'}</h1>
          <p className="login-subtitle">
            {step === 'request'
              ? 'Nhập email tài khoản của bạn để nhận mã xác thực OTP khôi phục mật khẩu.'
              : `Hệ thống đã gửi mã xác thực OTP gồm 6 số tới hộp thư của ${email}.`}
          </p>
        </header>

        {error && (
          <div className="banner-wrap">
            <ErrorBanner title="Thông báo" message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        {devOtpNotice && step === 'verify' && (
          <div style={{ marginTop: '14px', padding: '10px 14px', borderRadius: '8px', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af', fontSize: '12px' }}>
            <strong>Gợi ý mã OTP (Development mode):</strong> <code style={{ fontSize: '14px', fontWeight: 'bold' }}>{devOtpNotice}</code>
          </div>
        )}

        {step === 'request' ? (
          <form className="login-form" onSubmit={handleRequestOtp}>
            <div className="field-group">
              <label htmlFor="forgot-email">Địa chỉ Email đã đăng ký</label>
              <div className="input-wrap">
                <Icon name="mail" className="field-icon" />
                <input
                  id="forgot-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.vn"
                />
              </div>
            </div>

            <button className="primary-button" type="submit" disabled={loading}>
              {loading ? 'Đang gửi mã…' : <>Gửi mã OTP qua email <span aria-hidden="true">→</span></>}
            </button>
          </form>
        ) : (
          <form className="login-form" onSubmit={handleVerifyOtp}>
            <div className="field-group">
              <div className="label-row">
                <label htmlFor="otp-input">Mã xác thực OTP (6 chữ số)</label>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setStep('request')}
                  style={{ fontSize: '11px' }}
                >
                  Đổi email khác
                </button>
              </div>
              <div className="input-wrap">
                <Icon name="key" className="field-icon" />
                <input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  required
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Nhập 6 số mã OTP"
                  style={{ letterSpacing: '4px', fontSize: '16px', fontWeight: 'bold' }}
                />
              </div>
            </div>

            <button className="primary-button" type="submit" disabled={loading}>
              {loading ? 'Đang kiểm tra mã…' : <>Xác thực mã OTP <span aria-hidden="true">→</span></>}
            </button>

            <div style={{ textAlign: 'center', marginTop: '10px' }}>
              {countdown > 0 ? (
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Gửi lại mã sau <strong>{countdown}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => handleRequestOtp(null)}
                  disabled={loading}
                >
                  Chưa nhận được mã? Bấm gửi lại OTP
                </button>
              )}
            </div>
          </form>
        )}

        <p className="register-prompt">
          Nhớ lại mật khẩu?{' '}
          <button className="text-button register-link" type="button" onClick={() => onNavigate('login')}>
            Quay lại Đăng nhập
          </button>
        </p>
      </section>

      <footer className="login-footer">© 2026 CreditHub <span>·</span> Thanh toán an toàn cùng SePay</footer>
    </main>
  )
}
