import { useState } from 'react'
import { ErrorBanner } from '../../components/StateFeedback.jsx'

function Icon({ name, ...props }) {
  const paths = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>,
    eyeOff: <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a15 15 0 0 1-3 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.4 0 2.7-.3 3.8-.8"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  )
}

export function LoginView({
  uiStateMode,
  externalError,
  onDismissError,
  onLogin,
  onGoogleLogin,
  onRequestPasswordOtp,
  onVerifyPasswordOtp,
  onNavigate,
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState(null)
  const [loginLoading, setLoginLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [forgotModalOpen, setForgotModalOpen] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotStep, setForgotStep] = useState('email')
  const [recoveryToken, setRecoveryToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [forgotError, setForgotError] = useState(null)
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)

  const activeError =
    formError ||
    externalError ||
    (uiStateMode === 'error' ? 'Không thể đăng nhập. Vui lòng kiểm tra email và mật khẩu.' : null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!email.trim() || !password.trim()) {
      return setFormError('Vui lòng nhập đầy đủ email và mật khẩu.')
    }
    setFormError(null)
    setLoginLoading(true)
    try {
      const error = await onLogin(email.trim(), password)
      if (error) setFormError(error)
    } catch {
      setFormError('Không kết nối được tới dịch vụ đăng nhập. Hãy thử lại.')
    } finally {
      setLoginLoading(false)
    }
  }

  const handleGoogleClick = async () => {
    setFormError(null)
    setGoogleLoading(true)
    try {
      const error = await onGoogleLogin()
      if (error) setFormError(error)
    } catch {
      setFormError('Không thể bắt đầu đăng nhập Google. Hãy thử lại.')
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleForgotRequest = async (event) => {
    event.preventDefault()
    if (!forgotEmail.trim()) {
      return setForgotError('Vui lòng nhập email tài khoản của bạn.')
    }
    setForgotError(null)
    setForgotLoading(true)
    try {
      const error = await onRequestPasswordOtp(forgotEmail.trim())
      if (error) {
        setForgotError(error)
      } else {
        setForgotStep('otp')
      }
    } catch {
      setForgotError('Không gửi được email khôi phục. Hãy thử lại sau.')
    } finally {
      setForgotLoading(false)
    }
  }

  const handleForgotVerify = async (event) => {
    event.preventDefault()
    if (recoveryToken.trim().length < 6) {
      return setForgotError('Vui lòng nhập mã OTP hoặc mã khôi phục từ email.')
    }
    if (newPassword.length < 8) {
      return setForgotError('Mật khẩu mới cần ít nhất 8 ký tự.')
    }
    setForgotError(null)
    setForgotLoading(true)
    try {
      const error = await onVerifyPasswordOtp(forgotEmail.trim(), recoveryToken.trim(), newPassword)
      if (error) {
        setForgotError(error)
      } else {
        setForgotSent(true)
      }
    } catch {
      setForgotError('Không xác minh được mã. Hãy kiểm tra lại mã và thử lại.')
    } finally {
      setForgotLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-mark" aria-hidden="true">C</div>
        <p className="eyebrow">CREDITHUB · CREDIT WALLET</p>
        <header className="login-heading">
          <h1>Đăng nhập tài khoản</h1>
          <p className="login-subtitle">Quản lý số dư credit và theo dõi đơn hàng SePay của bạn.</p>
        </header>

        {activeError && (
          <div className="banner-wrap">
            <ErrorBanner
              title="Đăng nhập chưa thành công"
              message={activeError}
              onDismiss={() => {
                setFormError(null)
                onDismissError?.()
              }}
            />
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="field-group">
            <label htmlFor="login-email">Email</label>
            <div className="input-wrap">
              <Icon name="mail" className="field-icon" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@company.vn"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="field-group">
            <div className="label-row">
              <label htmlFor="login-password">Mật khẩu</label>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setForgotEmail(email)
                  setForgotSent(false)
                  setForgotError(null)
                  setForgotStep('email')
                  setForgotModalOpen(true)
                }}
              >
                Quên mật khẩu?
              </button>
            </div>
            <div className="input-wrap">
              <Icon name="lock" className="field-icon" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                required
              />
              <button
                className="icon-button reveal-button"
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                <Icon name={showPassword ? 'eyeOff' : 'eye'} />
              </button>
            </div>
          </div>

          <button className="primary-button" type="submit" disabled={loginLoading || googleLoading}>
            {loginLoading ? 'Đang đăng nhập…' : <>Đăng nhập <span aria-hidden="true">→</span></>}
          </button>
        </form>

        <div className="login-divider"><span>hoặc tiếp tục với</span></div>
        <button
          className="google-button"
          type="button"
          onClick={handleGoogleClick}
          disabled={googleLoading || loginLoading}
        >
          <span className="google-g" aria-hidden="true">G</span>
          {googleLoading ? 'Đang chuyển tới Google…' : 'Đăng nhập bằng Google'}
        </button>

        <p className="register-prompt">
          Chưa có tài khoản?{' '}
          <button className="text-button register-link" type="button" onClick={() => onNavigate('register')}>
            Đăng ký ngay
          </button>
        </p>
      </section>

      <footer className="login-footer">© 2026 CreditHub <span>·</span> Thanh toán an toàn cùng SePay</footer>

      {forgotModalOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setForgotModalOpen(false)
          }}
        >
          <section className="forgot-modal" role="dialog" aria-modal="true" aria-labelledby="forgot-title">
            <div className="modal-header">
              <div>
                <p className="eyebrow">HỖ TRỢ TÀI KHOẢN</p>
                <h2 id="forgot-title">Khôi phục mật khẩu</h2>
              </div>
              <button className="icon-button modal-close" type="button" onClick={() => setForgotModalOpen(false)} aria-label="Đóng">
                <Icon name="close" />
              </button>
            </div>

            {forgotSent ? (
              <div className="sent-state">
                <div className="success-mark">✓</div>
                <h3>Đã đổi mật khẩu</h3>
                <p>Mật khẩu mới đã được lưu. Bạn có thể đăng nhập bằng mật khẩu vừa tạo.</p>
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => {
                    setForgotModalOpen(false)
                    setForgotSent(false)
                    setForgotStep('email')
                  }}
                >
                  Quay lại đăng nhập
                </button>
              </div>
            ) : forgotStep === 'email' ? (
              <form className="forgot-form" onSubmit={handleForgotRequest}>
                <p>Nhập email tài khoản. Hệ thống sẽ gửi hướng dẫn khôi phục tới hộp thư của bạn.</p>
                <div className="field-group">
                  <label htmlFor="forgot-email">Email</label>
                  <div className="input-wrap">
                    <Icon name="mail" className="field-icon" />
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(event) => setForgotEmail(event.target.value)}
                      placeholder="email@cuaban.vn"
                    />
                  </div>
                </div>
                {forgotError && <p className="form-error-text">{forgotError}</p>}
                <div className="modal-actions">
                  <button className="secondary-button" type="button" onClick={() => setForgotModalOpen(false)}>
                    Hủy
                  </button>
                  <button className="primary-button" type="submit" disabled={forgotLoading}>
                    {forgotLoading ? 'Đang gửi…' : 'Gửi yêu cầu'}
                  </button>
                </div>
              </form>
            ) : (
              <form className="forgot-form" onSubmit={handleForgotVerify}>
                <p>Nhập mã OTP trong email và tạo mật khẩu mới cho <strong>{forgotEmail}</strong>.</p>
                <div className="field-group">
                  <label htmlFor="recovery-otp">Mã xác thực OTP</label>
                  <input
                    className="plain-input"
                    id="recovery-otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={recoveryToken}
                    onChange={(event) => setRecoveryToken(event.target.value)}
                    placeholder="Nhập mã 6 số trong email"
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="recovery-password">Mật khẩu mới</label>
                  <input
                    className="plain-input"
                    id="recovery-password"
                    type="password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Ít nhất 8 ký tự"
                    autoComplete="new-password"
                  />
                </div>
                {forgotError && <p className="form-error-text">{forgotError}</p>}
                <div className="modal-actions">
                  <button className="secondary-button" type="button" onClick={() => setForgotStep('email')}>
                    Quay lại
                  </button>
                  <button className="primary-button" type="submit" disabled={forgotLoading}>
                    {forgotLoading ? 'Đang xác minh…' : 'Xác minh và đổi mật khẩu'}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
