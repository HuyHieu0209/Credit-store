import { useState } from 'react'
import { ErrorBanner } from '../../components/StateFeedback.jsx'

function Icon({ name, ...props }) {
  const paths = {
    user: <><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>,
    eyeOff: <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.4 0 2.7-.3 3.8-.8"/></>,
    check: <><polyline points="20 6 9 17 4 12"/></>,
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  )
}

export function RegisterView({ onRegister, onNavigate }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [formError, setFormError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [confirmationEmail, setConfirmationEmail] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError(null)

    if (!fullName.trim()) {
      return setFormError('Vui lòng nhập họ và tên của bạn.')
    }
    if (!email.trim()) {
      return setFormError('Vui lòng nhập địa chỉ email.')
    }
    if (password.length < 8) {
      return setFormError('Mật khẩu cần có ít nhất 8 ký tự.')
    }
    if (password !== confirmPassword) {
      return setFormError('Mật khẩu xác nhận chưa khớp.')
    }

    setLoading(true)
    try {
      const result = await onRegister({ fullName: fullName.trim(), email: email.trim(), password })
      if (result?.error) {
        setFormError(result.error)
      } else if (result?.needsEmailConfirmation) {
        setConfirmationEmail(email.trim())
      } else if (result?.success) {
        setSuccessMessage(result.message || 'Đăng ký tài khoản thành công!')
      }
    } catch {
      setFormError('Không kết nối được tới dịch vụ đăng ký. Hãy thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-mark" aria-hidden="true">C</div>
        <p className="eyebrow">CREDITHUB · CREDIT WALLET</p>

        {confirmationEmail ? (
          <div className="sent-state register-confirmation">
            <div className="success-mark">✓</div>
            <h1>Kiểm tra email của bạn</h1>
            <p>Đã gửi liên kết xác nhận tới <strong>{confirmationEmail}</strong>. Xác nhận email để hoàn tất đăng ký, sau đó bạn có thể đăng nhập.</p>
            <button className="primary-button" type="button" onClick={() => onNavigate('login')}>Quay lại đăng nhập</button>
          </div>
        ) : successMessage ? (
          <div className="sent-state register-confirmation">
            <div className="success-mark">✓</div>
            <h1>Đăng ký thành công!</h1>
            <p>{successMessage}</p>
            <button className="primary-button" type="button" onClick={() => onNavigate('login')}>Đến trang đăng nhập</button>
          </div>
        ) : (
          <>
            <header className="login-heading">
              <h1>Tạo tài khoản mới</h1>
              <p className="login-subtitle">Đăng ký để nạp và quản lý số dư credit của bạn.</p>
            </header>

            {formError && (
              <div className="banner-wrap">
                <ErrorBanner title="Đăng ký chưa thành công" message={formError} onDismiss={() => setFormError(null)} />
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit}>
              <div className="field-group">
                <label htmlFor="register-name">Họ và tên</label>
                <div className="input-wrap">
                  <Icon name="user" className="field-icon" />
                  <input
                    id="register-name"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="register-email">Địa chỉ Email</label>
                <div className="input-wrap">
                  <Icon name="mail" className="field-icon" />
                  <input
                    id="register-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@cuaban.vn"
                  />
                </div>
              </div>

              <div className="field-group">
                <div className="label-row">
                  <label htmlFor="register-password">Mật khẩu</label>
                  <span className="caption-text" style={{ fontSize: '12px', opacity: 0.7 }}>Ít nhất 8 ký tự</span>
                </div>
                <div className="input-wrap">
                  <Icon name="lock" className="field-icon" />
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu an toàn"
                  />
                  <button
                    className="icon-button reveal-button"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    <Icon name={showPassword ? 'eyeOff' : 'eye'} />
                  </button>
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="register-confirm-password">Xác nhận lại mật khẩu</label>
                <div className="input-wrap">
                  <Icon name="lock" className="field-icon" />
                  <input
                    id="register-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu phía trên"
                  />
                  <button
                    className="icon-button reveal-button"
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    <Icon name={showConfirmPassword ? 'eyeOff' : 'eye'} />
                  </button>
                </div>
              </div>

              <button className="primary-button" type="submit" disabled={loading}>
                {loading ? 'Đang tạo tài khoản…' : <>Tạo tài khoản ngay <span aria-hidden="true">→</span></>}
              </button>
            </form>

            <p className="register-prompt">
              Đã có tài khoản?{' '}
              <button className="text-button register-link" type="button" onClick={() => onNavigate('login')}>
                Đăng nhập
              </button>
            </p>
          </>
        )}
      </section>

      <footer className="login-footer">© 2026 CreditHub <span>·</span> Thanh toán an toàn cùng SePay</footer>
    </main>
  )
}
