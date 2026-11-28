import { useEffect, useState } from 'react'
import { LoginView } from './views/public/LoginView.jsx'
import { RegisterView } from './views/public/RegisterView.jsx'
import { SCREENS_META } from './data/mockData.js'
import { supabase } from './lib/supabase.js'
import { fetchUserProfile, registerUserBackend } from './lib/api.js'
import './App.css'

function formatAuthError(msg) {
  if (!msg) return 'Đã có lỗi xảy ra. Vui lòng thử lại.'
  const lower = msg.toLowerCase()
  if (lower.includes('invalid login credentials')) {
    return 'Email hoặc mật khẩu không chính xác.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Email của bạn chưa được kích hoạt. Vui lòng kiểm tra hộp thư (cả thư mục Spam) để kích hoạt tài khoản.'
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return 'Địa chỉ email này đã được đăng ký. Vui lòng sử dụng chức năng Đăng nhập.'
  }
  if (lower.includes('password should be at least') || lower.includes('at least 8 characters')) {
    return 'Mật khẩu cần tối thiểu 8 ký tự.'
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Bạn đã thực hiện quá nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau vài phút.'
  }
  return msg
}

export default function App() {
  const [screen, setScreen] = useState('login')
  const [session, setSession] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [authError, setAuthError] = useState(null)
  const [loadingProfile, setLoadingProfile] = useState(true)

  // 1. Khởi tạo session ban đầu và lắng nghe sự thay đổi Auth State
  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) {
        setAuthError(formatAuthError(error.message))
      }
      setSession(data.session)
      if (!data.session) {
        setLoadingProfile(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession)
        if (!nextSession) {
          setCurrentUser(null)
          setLoadingProfile(false)
        }
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // 2. Tải và đồng bộ profile người dùng khi session thay đổi
  useEffect(() => {
    let active = true

    if (!session?.user) {
      setCurrentUser(null)
      setLoadingProfile(false)
      return () => { active = false }
    }

    setLoadingProfile(true)

    async function loadUserProfile() {
      let profile = null

      // Bước 1: Thử truy vấn trực tiếp từ Supabase client (hoạt động khi đã cấu hình RLS policy)
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name, email, role, credit_balance, created_at')
          .eq('id', session.user.id)
          .maybeSingle()

        if (!error && data) {
          profile = data
        }
      } catch {
        // Tiếp tục bước 2
      }

      // Bước 2: Nếu chưa có profile hoặc RLS chặn, gọi backend API (service role bypass RLS & tự động khởi tạo)
      if (!profile && session.access_token) {
        const { data: backendProfile } = await fetchUserProfile(session.access_token)
        if (backendProfile) {
          profile = backendProfile
        }
      }

      if (!active) return

      if (profile) {
        setAuthError(null)
        setCurrentUser(profile)
        setScreen(profile.role === 'admin' ? 'admin-dashboard' : 'user-dashboard')
        setLoadingProfile(false)
      } else {
        // Trường hợp cả trực tiếp và backend đều không lấy được
        const errMsg = 'Tài khoản chưa có hồ sơ trong bảng profiles. Vui lòng đảm bảo backend Express đang chạy hoặc đã thực thi file backend/sql/profiles_auth.sql trong Supabase.'
        setAuthError(errMsg)
        setCurrentUser(null)
        setLoadingProfile(false)
      }
    }

    loadUserProfile()

    return () => { active = false }
  }, [session])

  // Xử lý Đăng nhập
  const handleLogin = async (email, password) => {
    setAuthError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      return formatAuthError(error.message)
    }
    return null
  }

  // Xử lý Đăng ký
  const handleRegister = async ({ fullName, email, password }) => {
    setAuthError(null)

    // Thử tạo tài khoản qua backend API trước (tự động verify email và tạo profile ngay lập tức)
    const backendResult = await registerUserBackend({ fullName, email, password })
    if (backendResult?.success) {
      // Sau khi backend tạo tài khoản thành công, tự động đăng nhập luôn
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
      if (!loginError) {
        return { success: true }
      }
      return { success: true, message: 'Đăng ký thành công! Hãy đăng nhập bằng tài khoản vừa tạo.' }
    }

    // Nếu backend báo lỗi xác thực cụ thể (như email đã tồn tại), trả về lỗi
    if (backendResult?.error && !backendResult.error.includes('Không thể kết nối đến máy chủ')) {
      return { error: backendResult.error }
    }

    // Fallback: Đăng ký trực tiếp qua Supabase Auth SDK nếu backend không phản hồi
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: window.location.origin,
      },
    })

    if (error) {
      return { error: formatAuthError(error.message) }
    }

    // Nếu Supabase yêu cầu xác nhận email qua link
    if (!data.session) {
      return { needsEmailConfirmation: true }
    }

    return { success: true }
  }

  // Xử lý Đăng nhập Google
  const handleGoogleLogin = async () => {
    setAuthError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    return error ? formatAuthError(error.message) : null
  }

  // Yêu cầu mã khôi phục mật khẩu
  const handleRequestPasswordOtp = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    return error ? formatAuthError(error.message) : null
  }

  // Xác minh OTP và cập nhật mật khẩu mới
  const handleVerifyPasswordOtp = async (email, token, password) => {
    const { error: verifyError } = await supabase.auth.verifyOtp({ email, token, type: 'recovery' })
    if (verifyError) {
      return formatAuthError(verifyError.message)
    }
    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      return formatAuthError(updateError.message)
    }
    await supabase.auth.signOut()
    setSession(null)
    setCurrentUser(null)
    setScreen('login')
    return null
  }

  // Đăng xuất
  const handleLogout = async () => {
    await supabase.auth.signOut()
    setCurrentUser(null)
    setSession(null)
    setScreen('login')
  }

  // Trạng thái đang tải tài khoản
  if (loadingProfile && session) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand-mark" aria-hidden="true">C</div>
          <p className="login-subtitle">Đang kiểm tra và tải thông tin tài khoản…</p>
        </section>
      </main>
    )
  }

  // Nếu chưa đăng nhập hoặc chưa tải xong currentUser
  if (!session || !currentUser) {
    if (screen === 'register') {
      return <RegisterView onRegister={handleRegister} onNavigate={setScreen} />
    }
    return (
      <LoginView
        uiStateMode={authError ? 'error' : 'normal'}
        externalError={authError}
        onDismissError={() => setAuthError(null)}
        onLogin={handleLogin}
        onGoogleLogin={handleGoogleLogin}
        onRequestPasswordOtp={handleRequestPasswordOtp}
        onVerifyPasswordOtp={handleVerifyPasswordOtp}
        onNavigate={setScreen}
      />
    )
  }

  // Đã đăng nhập thành công
  const screenMeta = SCREENS_META.find((item) => item.id === screen)
  return (
    <main className="login-page">
      <section className="login-card signed-in-card">
        <div className="brand-mark" aria-hidden="true">C</div>
        <p className="eyebrow">CREDITHUB · {screenMeta?.cluster === 'admin' ? 'QUẢN TRỊ' : 'TÀI KHOẢN'}</p>
        <h1>Xin chào, {currentUser.full_name || currentUser.email}</h1>
        <p className="login-subtitle">
          Bạn đã đăng nhập thành công với vai trò <strong>{currentUser.role === 'admin' ? 'Quản trị viên (Admin)' : 'Người dùng (User)'}</strong>.
        </p>

        <div className="account-summary">
          <span>Email</span>
          <strong>{currentUser.email}</strong>
          <span>Số dư credit</span>
          <strong>{Number(currentUser.credit_balance || 0).toLocaleString('vi-VN')} credits</strong>
          <span>Vai trò</span>
          <strong>{currentUser.role}</strong>
        </div>

        <button className="primary-button" type="submit" onClick={handleLogout} style={{ marginTop: '20px' }}>
          Đăng xuất
        </button>
      </section>
    </main>
  )
}
