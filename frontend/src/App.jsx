import { useEffect, useState } from 'react'
import { LoginView } from './views/public/LoginView.jsx'
import { RegisterView } from './views/public/RegisterView.jsx'
import { ForgotPasswordOtpView } from './views/public/ForgotPasswordOtpView.jsx'
import { ResetPasswordView } from './views/public/ResetPasswordView.jsx'
import { PackageCheckoutView } from './views/public/PackageCheckoutView.jsx'
import { StorefrontView } from './views/public/StorefrontView.jsx'
import { SepayCheckoutView } from './views/user/SepayCheckoutView.jsx'
import { UserDashboardView } from './views/user/UserDashboardView.jsx'
import { UserOrdersView } from './views/user/UserOrdersView.jsx'
import { UserTransactionsView } from './views/user/UserTransactionsView.jsx'
import { UserProfileView } from './views/user/UserProfileView.jsx'
import { AdminDashboardView } from './views/admin/AdminDashboardView.jsx'
import { AdminPackagesView } from './views/admin/AdminPackagesView.jsx'
import { AdminOrdersView } from './views/admin/AdminOrdersView.jsx'
import { AdminUsersView } from './views/admin/AdminUsersView.jsx'
import { WorkspaceShell } from './components/WorkspaceShell.jsx'
import { SCREENS_META } from './data/mockData.js'
import { supabase } from './lib/supabase.js'
import {
  fetchUserProfile,
  registerUserBackend,
  requestForgotOtp,
  verifyForgotOtp,
  submitResetPassword,
  fetchPackages,
  createOrder,
  fetchOrders,
  updateUserProfile,
  confirmPaymentOrder,
  expireOrderApi,
  fetchTransactions,
  fetchAdminOverview,
  saveAdminPackage,
  toggleAdminPackage,
  adjustAdminCredits,
  approveAdminOrder,
  cancelAdminOrder,
} from './lib/api.js'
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

function AccountNav({ screen, onNavigate, onLogout }) {
  const links = [['user-dashboard', 'Tổng quan'], ['storefront', 'Mua credit'], ['user-orders', 'Đơn hàng'], ['user-transactions', 'Sổ cái'], ['user-profile', 'Hồ sơ']]
  return <nav className="account-nav" aria-label="Điều hướng tài khoản">
    <strong>CreditHub</strong>
    <div>{links.map(([id, label]) => <button key={id} type="button" className={screen === id ? 'active' : ''} onClick={() => onNavigate(id)}>{label}</button>)}</div>
    <button type="button" className="account-nav-logout" onClick={onLogout}>Đăng xuất</button>
  </nav>
}

// Bảng ánh xạ Screen ID <-> Đường dẫn URL
const SCREEN_ROUTES = [
  { screen: 'storefront', path: '/' },
  { screen: 'login', path: '/login' },
  { screen: 'register', path: '/register' },
  { screen: 'forgot-password', path: '/forgot-password' },
  { screen: 'reset-password', path: '/reset-password' },
  { screen: 'checkout', path: '/checkout' },
  { screen: 'sepay-qr', path: '/payment' },
  { screen: 'user-dashboard', path: '/user/dashboard' },
  { screen: 'user-orders', path: '/user/orders' },
  { screen: 'user-transactions', path: '/user/transactions' },
  { screen: 'user-profile', path: '/user/profile' },
  { screen: 'admin-dashboard', path: '/admin/dashboard' },
  { screen: 'admin-packages', path: '/admin/packages' },
  { screen: 'admin-orders', path: '/admin/orders' },
  { screen: 'admin-users', path: '/admin/users' },
]

function getScreenFromPath(pathname) {
  const cleanPath = pathname.replace(/\/+$/, '') || '/'
  const found = SCREEN_ROUTES.find((r) => r.path === cleanPath)
  if (found) return found.screen
  if (cleanPath.startsWith('/user')) return 'user-dashboard'
  if (cleanPath.startsWith('/admin')) return 'admin-dashboard'
  return 'storefront'
}

function getPathFromScreen(screenId) {
  const found = SCREEN_ROUTES.find((r) => r.screen === screenId)
  return found ? found.path : '/'
}

export default function App() {
  const [screen, setScreenState] = useState(() => getScreenFromPath(window.location.pathname))

  const setScreen = (nextScreen, replace = false) => {
    setScreenState(nextScreen)
    const targetPath = getPathFromScreen(nextScreen)
    if (window.location.pathname !== targetPath) {
      if (replace) {
        window.history.replaceState({ screen: nextScreen }, '', targetPath)
      } else {
        window.history.pushState({ screen: nextScreen }, '', targetPath)
      }
    }
  }

  // Lắng nghe sự kiện Back / Forward của trình duyệt
  useEffect(() => {
    const handlePopState = () => {
      const targetScreen = getScreenFromPath(window.location.pathname)
      setScreenState(targetScreen)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])
  const [session, setSession] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [authError, setAuthError] = useState(null)
  const [loadingProfile, setLoadingProfile] = useState(true)

  // Danh sách gói credit tải từ database Supabase thật
  const [packages, setPackages] = useState([])
  const [selectedPackageId, setSelectedPackageId] = useState(null)
  const [pendingPurchase, setPendingPurchase] = useState(false)
  const [createdOrder, setCreatedOrder] = useState(null)
  const [orders, setOrders] = useState([])
  const [transactions, setTransactions] = useState([])
  const [activeOrderId, setActiveOrderId] = useState(null)
  const [orderError, setOrderError] = useState(null)
  const [adminProfiles, setAdminProfiles] = useState([])
  const [adminPackages, setAdminPackages] = useState([])
  const [adminError, setAdminError] = useState('')

  // Lưu trữ dữ liệu phiên khôi phục mật khẩu (Email và ResetToken sau khi xác thực OTP)
  const [resetFlowData, setResetFlowData] = useState({ email: '', resetToken: '' })

  // 0. Tải danh sách gói credit thật từ Supabase qua backend
  useEffect(() => {
    fetchPackages().then(({ data }) => {
      if (data && data.length > 0) {
        setPackages(data)
        setSelectedPackageId(data[0].id)
      }
    })
  }, [])

  // 1. Khởi tạo session ban đầu và lắng nghe sự thay đổi Auth State (hỗ trợ cả Google OAuth redirect)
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

  // 2. Tải và đồng bộ profile người dùng khi session thay đổi (hỗ trợ cả Email & Google Login)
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

      // Bước 1: Thử truy vấn trực tiếp từ Supabase client (khi đã cấu hình RLS policy)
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

      // Bước 2: Nếu chưa có profile hoặc RLS chặn (hoặc user mới đăng nhập lần đầu qua Google),
      // gọi backend API (service role bypass RLS & tự động khởi tạo profile với role User)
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
        if (pendingPurchase) {
          setScreen('checkout')
        } else {
          setScreenState((current) => {
            let next = current
            if (current === 'login' || current === 'register') {
              next = profile.role === 'admin' ? 'admin-dashboard' : 'user-dashboard'
            } else if (current === 'storefront' && profile.role === 'admin') {
              next = 'admin-dashboard'
            }
            const targetPath = getPathFromScreen(next)
            if (window.location.pathname !== targetPath) {
              window.history.replaceState({ screen: next }, '', targetPath)
            }
            return next
          })
        }
        setLoadingProfile(false)
      } else {
        const errMsg =
          'Tài khoản chưa có hồ sơ trong bảng profiles. Vui lòng đảm bảo backend Express đang chạy hoặc đã thực thi file backend/sql/profiles_auth.sql trong Supabase.'
        setAuthError(errMsg)
        setCurrentUser(null)
        setLoadingProfile(false)
      }
    }

    loadUserProfile()

    return () => { active = false }
  }, [session])

  useEffect(() => {
    if (!session?.access_token || !currentUser) { setOrders([]); setTransactions([]); return }
    if (currentUser.role === 'admin') return
    fetchOrders(session.access_token).then(({ data }) => { if (data) setOrders(data) })
    fetchTransactions(session.access_token).then(({ data }) => { if (data) setTransactions(data) })
  }, [session?.access_token, currentUser?.id, currentUser?.role])

  useEffect(() => {
    if (currentUser?.role !== 'admin' || !session?.access_token) return
    fetchAdminOverview(session.access_token).then(({ data, error }) => {
      if (error) { setAdminError(error); return }
      setAdminError('')
      setAdminProfiles(data.profiles || [])
      setAdminPackages(data.packages || [])
      setOrders(data.orders || [])
      setTransactions(data.transactions || [])
    })
  }, [currentUser?.id, currentUser?.role, session?.access_token])

  useEffect(() => {
    if (currentUser && currentUser.role !== 'admin' && screen.startsWith('admin-')) setScreen('user-dashboard')
  }, [currentUser, screen])

  // 01. Xử lý Đăng nhập Email + Mật khẩu
  const handleLogin = async (email, password) => {
    setAuthError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      return formatAuthError(error.message)
    }
    return null
  }

  // 01. Xử lý Đăng nhập Google
  const handleGoogleLogin = async () => {
    setAuthError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    })
    return error ? formatAuthError(error.message) : null
  }

  // 02. Xử lý Đăng ký tài khoản (mặc định role User)
  const handleRegister = async ({ fullName, email, password }) => {
    setAuthError(null)

    const backendResult = await registerUserBackend({ fullName, email, password })
    if (backendResult?.success) {
      const { error: loginError } = await supabase.auth.signInWithPassword({ email, password })
      if (!loginError) {
        return { success: true }
      }
      return { success: true, message: 'Đăng ký thành công! Hãy đăng nhập bằng tài khoản vừa tạo.' }
    }

    if (backendResult?.error && !backendResult.error.includes('Không thể kết nối đến máy chủ')) {
      return { error: backendResult.error }
    }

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

    if (!data.session) {
      return { needsEmailConfirmation: true }
    }

    return { success: true }
  }

  // 03. Yêu cầu mã OTP khôi phục mật khẩu
  const handleRequestForgotOtp = async (email) => {
    return await requestForgotOtp(email)
  }

  // 03. Xác thực mã OTP
  const handleVerifyForgotOtp = async (email, otp) => {
    return await verifyForgotOtp(email, otp)
  }

  // 04. Đặt lại mật khẩu mới sau khi xác thực OTP
  const handleSubmitResetPassword = async ({ email, resetToken, newPassword }) => {
    return await submitResetPassword({ email, resetToken, newPassword })
  }

  // Đăng xuất
  const handleLogout = async () => {
    await supabase.auth.signOut()
    setCurrentUser(null)
    setSession(null)
    setPendingPurchase(false)
    setScreen('storefront')
  }

  // 05. Chọn gói ở màn hình Trang chủ -> chuyển sang màn hình 06 Chi tiết sản phẩm
  const handleSelectPackage = (packageId) => {
    setSelectedPackageId(packageId)
    setCreatedOrder(null)
    setOrderError(null)

    if (!currentUser) {
      setPendingPurchase(true)
      setScreen('login')
      return
    }

    setScreen('checkout')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 06. Tạo đơn hàng THẬT vào bảng orders trên Supabase
  const handleCreateOrder = async (packageId, quantity, buyerName, buyerEmail) => {
    setOrderError(null)
    const result = await createOrder({
      packageId,
      quantity,
      buyerName: buyerName || currentUser?.full_name,
      buyerEmail: buyerEmail || currentUser?.email,
      token: session?.access_token,
    })

    if (result.error) {
      setOrderError(result.error)
      return
    }

    const order = {
      ...result.order,
      user_id: currentUser.id,
      user_name: result.order.buyer_name || currentUser.full_name,
      user_email: result.order.buyer_email || currentUser.email,
      amount_vnd: result.order.amount,
      credits_amount: result.order.credits_granted,
      payment_method: 'SePay',
    }
    setCreatedOrder(order)
    setOrders((existing) => [order, ...existing.filter((item) => item.id !== order.id)])
    setActiveOrderId(order.id)
    setScreen('sepay-qr')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const activeOrder = orders.find((order) => order.id === activeOrderId) || createdOrder

  const handleConfirmPayment = async (orderId) => {
    const res = await confirmPaymentOrder({ orderId, token: session?.access_token })
    if (res?.success) {
      const updatedOrder = res.order
      setOrders((items) => items.map((item) => (item.id === orderId || item.order_code === orderId) ? { ...item, ...updatedOrder } : item))
      setCreatedOrder((order) => (order?.id === orderId || order?.order_code === orderId) ? { ...order, ...updatedOrder } : order)
      if (typeof res.newBalance === 'number') {
        setCurrentUser((user) => ({ ...user, credit_balance: res.newBalance }))
      }
      if (session?.access_token) {
        fetchTransactions(session.access_token).then(({ data }) => { if (data) setTransactions(data) })
      }
      return { success: true }
    }
    return { error: res?.error || 'Chưa nhận được xác nhận thanh toán từ SePay.' }
  }

  const handleUpdateOrderStatus = async (orderId, status) => {
    if (status === 'expired') {
      const result = await expireOrderApi({ orderId, token: session?.access_token })
      if (result?.error) return { error: result.error }
    }
    setOrders((items) => items.map((item) => item.id === orderId ? { ...item, status } : item))
    setCreatedOrder((order) => order?.id === orderId ? { ...order, status } : order)
    return { success: true }
  }

  const handleUpdateProfileName = async (fullName) => {
    const result = await updateUserProfile({ fullName, token: session?.access_token })
    if (result.error) return { error: result.error }
    setCurrentUser(result.data)
    return { success: true }
  }

  const refreshAdminData = async () => {
    const { data, error } = await fetchAdminOverview(session?.access_token)
    if (error) { setAdminError(error); return { error } }
    setAdminError('')
    setAdminProfiles(data.profiles || [])
    setAdminPackages(data.packages || [])
    setOrders(data.orders || [])
    setTransactions(data.transactions || [])
    return { success: true }
  }

  const handleSaveAdminPackage = async (packageData, packageId) => {
    const { error } = await saveAdminPackage({ token: session?.access_token, packageData, packageId })
    if (error) return { error }
    return refreshAdminData()
  }

  const handleToggleAdminPackage = async (packageId) => {
    const { error } = await toggleAdminPackage({ token: session?.access_token, packageId })
    if (error) setAdminError(error)
    else await refreshAdminData()
  }

  const handleAdjustAdminCredits = async (userId, type, amount, reason) => {
    const delta = type === 'credit_in' ? Math.abs(amount) : -Math.abs(amount)
    const { error } = await adjustAdminCredits({ token: session?.access_token, userId, delta, reason })
    if (error) return { error }
    await refreshAdminData()
    return { success: true }
  }

  const handleApproveAdminOrder = async (orderId) => {
    const { error } = await approveAdminOrder({ token: session?.access_token, orderId })
    if (error) return { error }
    await refreshAdminData()
    return { success: true }
  }

  const handleCancelAdminOrder = async (orderId) => {
    const { error } = await cancelAdminOrder({ token: session?.access_token, orderId })
    if (error) return { error }
    await refreshAdminData()
    return { success: true }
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

  // Nếu chưa đăng nhập:
  if (!session || !currentUser) {
    // 05: Màn hình Trang chủ (Khách vãng lai xem danh sách gói credit)
    if (screen === 'storefront') {
      return (
        <StorefrontView
          packages={packages}
          onSelectPackage={handleSelectPackage}
          onNavigate={setScreen}
        />
      )
    }

    // 02: Màn hình Đăng ký
    if (screen === 'register') {
      return <RegisterView onRegister={handleRegister} onNavigate={setScreen} />
    }

    // 03: Màn hình Quên mật khẩu & OTP
    if (screen === 'forgot-password') {
      return (
        <ForgotPasswordOtpView
          onRequestOtp={handleRequestForgotOtp}
          onVerifyOtp={handleVerifyForgotOtp}
          onSuccess={({ email, resetToken }) => {
            setResetFlowData({ email, resetToken })
            setScreen('reset-password')
          }}
          onNavigate={setScreen}
        />
      )
    }

    // 04: Màn hình Đặt lại mật khẩu
    if (screen === 'reset-password') {
      return (
        <ResetPasswordView
          email={resetFlowData.email}
          resetToken={resetFlowData.resetToken}
          onSubmitReset={handleSubmitResetPassword}
          onNavigate={setScreen}
        />
      )
    }

    // 01: Màn hình Đăng nhập (Mặc định khi cần xác thực)
    return (
      <LoginView
        uiStateMode={authError ? 'error' : 'normal'}
        externalError={authError}
        onDismissError={() => setAuthError(null)}
        onLogin={handleLogin}
        onGoogleLogin={handleGoogleLogin}
        onNavigate={setScreen}
      />
    )
  }

  const adminScreens = ['admin-dashboard', 'admin-packages', 'admin-orders', 'admin-users']
  if (adminScreens.includes(screen) && currentUser.role === 'admin') {
    return <WorkspaceShell mode="admin" activeScreen={screen} currentUser={currentUser} onNavigate={setScreen} onLogout={handleLogout}>
      {adminError && <div className="admin-form-error">{adminError} <button type="button" onClick={refreshAdminData}>Thử tải lại</button></div>}
      {screen === 'admin-dashboard' && <AdminDashboardView profiles={adminProfiles} orders={orders} transactions={transactions} onNavigate={setScreen}/>}
      {screen === 'admin-packages' && <AdminPackagesView packages={adminPackages} onSavePackage={handleSaveAdminPackage} onToggleActive={handleToggleAdminPackage}/>}
      {screen === 'admin-orders' && <AdminOrdersView orders={orders} onApprove={handleApproveAdminOrder} onCancel={handleCancelAdminOrder}/>}
      {screen === 'admin-users' && <AdminUsersView profiles={adminProfiles} onAdjustCredits={handleAdjustAdminCredits}/>}
    </WorkspaceShell>
  }

  // 05: Màn hình Trang chủ khi ĐÃ ĐĂNG NHẬP
  if (screen === 'storefront') {
    return (
      <StorefrontView
        packages={packages}
        currentUser={currentUser}
        onSelectPackage={handleSelectPackage}
        onNavigate={setScreen}
        onLogout={handleLogout}
      />
    )
  }

  // 06: Màn hình Chi tiết sản phẩm & Đặt mua (Checkout)
  if (screen === 'checkout') {
    return (
      <PackageCheckoutView
        packages={packages}
        selectedPackageId={selectedPackageId || packages[0]?.id}
        currentUser={currentUser}
        onChangeSelectedPackage={setSelectedPackageId}
        onCreateOrder={handleCreateOrder}
        onNavigate={setScreen}
      />
    )
  }

  const accountScreens = ['user-dashboard', 'user-orders', 'user-transactions', 'user-profile']
  if (screen === 'sepay-qr' && activeOrder) {
    return <><AccountNav screen={screen} onNavigate={setScreen} onLogout={handleLogout}/><SepayCheckoutView order={activeOrder} onConfirmPayment={handleConfirmPayment} onExpireOrder={(id) => handleUpdateOrderStatus(id, 'expired')} onNavigate={setScreen}/></>
  }
  if (accountScreens.includes(screen)) {
    return <div className="account-shell"><AccountNav screen={screen} onNavigate={setScreen} onLogout={handleLogout}/><main className="account-content">
      {screen === 'user-dashboard' && <><h1 className="account-heading">Tổng quan tài khoản</h1><UserDashboardView currentUser={currentUser} orders={orders} transactions={transactions} onNavigate={setScreen} onResumeOrderPayment={(id) => { setActiveOrderId(id); setScreen('sepay-qr') }}/></>}
      {screen === 'user-orders' && <UserOrdersView currentUser={currentUser} orders={orders} onNavigate={setScreen} onResumePayment={(id) => { setActiveOrderId(id); setScreen('sepay-qr') }} />}
      {screen === 'user-transactions' && <UserTransactionsView currentUser={currentUser} transactions={transactions}/>}
      {screen === 'user-profile' && <UserProfileView currentUser={currentUser} onUpdateName={handleUpdateProfileName}/>}
    </main></div>
  }

  // Màn hình Thông báo Đơn hàng đã tạo THẬT trong Supabase
  if (screen === 'order-created' && createdOrder) {
    return (
      <main className="checkout-page">
        <button className="checkout-back" type="button" onClick={() => setScreen('storefront')}>
          ← Quay lại cửa hàng
        </button>
        <section className="checkout-summary order-created-card">
          <div className="brand-mark" style={{ margin: '0 auto 12px' }}>✓</div>
          <p className="store-eyebrow">ĐÃ LƯU VÀO DATABASE SUPABASE</p>
          <h1>Đơn hàng đã được tạo thành công!</h1>
          <p className="order-code">{createdOrder.order_code}</p>

          <div className="summary-line">
            <span>Gói credit</span>
            <strong>{createdOrder.package_name}</strong>
          </div>
          <div className="summary-line">
            <span>Số lượng</span>
            <strong>{createdOrder.quantity} gói</strong>
          </div>
          <div className="summary-line">
            <span>Credit nhận được</span>
            <strong className="summary-credit">{Number(createdOrder.credits_granted || 0).toLocaleString('vi-VN')} credits</strong>
          </div>
          <div className="summary-line">
            <span>Trạng thái đơn</span>
            <strong style={{ color: '#d97706' }}>Chờ thanh toán ({createdOrder.status})</strong>
          </div>
          <div className="summary-line">
            <span>Nội dung chuyển khoản SePay</span>
            <strong style={{ color: '#2563eb' }}>{createdOrder.transfer_content}</strong>
          </div>
          <div className="summary-total">
            <span>Tổng thanh toán</span>
            <strong>{Number(createdOrder.amount || 0).toLocaleString('vi-VN')}₫</strong>
          </div>

          <button
            className="package-buy package-buy-featured summary-submit"
            type="button"
            onClick={() => setScreen('storefront')}
          >
            Quay về trang chủ
          </button>
        </section>
      </main>
    )
  }

  // Màn hình Dashboard Quản trị hoặc Người dùng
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
          <span>Vai trò tài khoản</span>
          <strong>{currentUser.role === 'admin' ? 'Admin' : 'User'}</strong>
        </div>

        <button className="primary-button" type="button" onClick={handleLogout} style={{ marginTop: '20px' }}>
          Đăng xuất
        </button>
        <button
          className="store-secondary-button account-store-button"
          type="button"
          onClick={() => setScreen('storefront')}
          style={{ marginTop: '10px', width: '100%' }}
        >
          Tới cửa hàng gói credit
        </button>
      </section>
    </main>
  )
}
