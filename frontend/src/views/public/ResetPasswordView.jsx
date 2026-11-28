import { useState } from 'react'
import { ErrorBanner } from '../../components/StateFeedback.jsx'

function Icon({ name, ...props }) {
  const paths = {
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

export function ResetPasswordView({ email, resetToken, onSubmitReset, onNavigate }) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError(null)

    if (password.length < 8) {
      return setError('Mật khẩu mới phải có ít nhất 8 ký tự.')
    }
    if (password !== confirmPassword) {
      return setError('Mật khẩu xác nhận không khớp.')
    }

    setLoading(true)
    try {
      const result = await onSubmitReset({ email, resetToken, newPassword: password })
      if (result?.error) {
        setError(result.error)
      } else {
        setSuccess(true)
      }
    } catch {
      setError('Không thể cập nhật mật khẩu mới lúc này. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-mark" aria-hidden="true">C</div>
        <p className="eyebrow">CREDITHUB · MÀN HÌNH 04</p>

        {success ? (
          <div className="sent-state">
            <div className="success-mark">✓</div>
            <header className="login-heading">
              <h1>Đổi mật khẩu thành công!</h1>
              <p className="login-subtitle">
                Mật khẩu mới của tài khoản <strong>{email}</strong> đã được lưu an toàn.
              </p>
            </header>
            <div style={{ marginTop: '24px' }}>
              <button
                className="primary-button"
                type="button"
                onClick={() => onNavigate('login')}
              >
                Đăng nhập ngay bằng mật khẩu mới
              </button>
            </div>
          </div>
        ) : (
          <>
            <header className="login-heading">
              <h1>Đặt lại mật khẩu</h1>
              <p className="login-subtitle">
                Tạo mật khẩu mới an toàn cho tài khoản <strong>{email}</strong>.
              </p>
            </header>

            {error && (
              <div className="banner-wrap">
                <ErrorBanner title="Thông báo lỗi" message={error} onDismiss={() => setError(null)} />
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit}>
              <div className="field-group">
                <div className="label-row">
                  <label htmlFor="reset-new-password">Mật khẩu mới</label>
                  <span style={{ fontSize: '12px', opacity: 0.7 }}>Tối thiểu 8 ký tự</span>
                </div>
                <div className="input-wrap">
                  <Icon name="lock" className="field-icon" />
                  <input
                    id="reset-new-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu mới"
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
                <label htmlFor="reset-confirm-password">Xác nhận mật khẩu mới</label>
                <div className="input-wrap">
                  <Icon name="lock" className="field-icon" />
                  <input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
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
                {loading ? 'Đang cập nhật…' : <>Lưu mật khẩu mới <span aria-hidden="true">→</span></>}
              </button>
            </form>

            <p className="register-prompt">
              Bỏ qua và quay lại?{' '}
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
