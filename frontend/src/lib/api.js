/**
 * Giao tiếp với backend Express server (chạy tại http://localhost:9999)
 */

// 1. Lấy thông tin profile
export async function fetchUserProfile(token) {
  try {
    const res = await fetch('/api/auth/profile', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.error || 'Không thể lấy thông tin hồ sơ.')
    }
    return { data: data.profile, error: null }
  } catch (err) {
    return { data: null, error: err.message }
  }
}

// 2. Đăng ký tài khoản
export async function registerUserBackend({ fullName, email, password }) {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fullName, email, password }),
    })
    const data = await res.json()
    if (!res.ok) {
      return { error: data.error || 'Đăng ký không thành công.' }
    }
    return { success: true, message: data.message, user: data.user }
  } catch (err) {
    return { error: 'Không thể kết nối đến máy chủ đăng ký: ' + err.message }
  }
}

// 3. Màn hình 03: Quên mật khẩu & Gửi mã OTP
export async function requestForgotOtp(email) {
  try {
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const data = await res.json()
    if (!res.ok) {
      return { error: data.error || 'Không thể gửi mã OTP.' }
    }
    return { success: true, message: data.message, devOtp: data.devOtp }
  } catch (err) {
    return { error: 'Lỗi kết nối máy chủ khi gửi OTP: ' + err.message }
  }
}

// 4. Màn hình 03: Xác thực mã OTP
export async function verifyForgotOtp(email, otp) {
  try {
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp }),
    })
    const data = await res.json()
    if (!res.ok) {
      return { error: data.error || 'Mã OTP không hợp lệ.' }
    }
    return { success: true, message: data.message, resetToken: data.resetToken }
  } catch (err) {
    return { error: 'Lỗi kết nối máy chủ khi xác thực OTP: ' + err.message }
  }
}

// 5. Màn hình 04: Đặt lại mật khẩu mới
export async function submitResetPassword({ email, resetToken, newPassword }) {
  try {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, resetToken, newPassword }),
    })
    const data = await res.json()
    if (!res.ok) {
      return { error: data.error || 'Không thể đổi mật khẩu.' }
    }
    return { success: true, message: data.message }
  } catch (err) {
    return { error: 'Lỗi kết nối máy chủ khi cập nhật mật khẩu: ' + err.message }
  }
}

// 6. Màn hình 05: Danh sách sản phẩm / gói credit từ Supabase
export async function fetchPackages() {
  try {
    const res = await fetch('/api/packages')
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.error || 'Không thể tải danh sách gói credit.')
    }
    return { data: data.packages || [], error: null }
  } catch (err) {
    return { data: null, error: err.message }
  }
}

// 7. Màn hình 06: Chi tiết gói credit
export async function fetchPackageById(id) {
  try {
    const res = await fetch(`/api/packages/${id}`)
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data.error || 'Không thể tải thông tin gói.')
    }
    return { data: data.package, error: null }
  } catch (err) {
    return { data: null, error: err.message }
  }
}

// 8. Màn hình 06: Tạo đơn hàng thật vào bảng orders
export async function createOrder({ packageId, quantity, buyerName, buyerEmail, token }) {
  try {
    const headers = { 'Content-Type': 'application/json' }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify({ packageId, quantity, buyerName, buyerEmail }),
    })

    const data = await res.json()
    if (!res.ok) {
      return { error: data.error || 'Không thể tạo đơn hàng.' }
    }
    return { success: true, order: data.order, package: data.package }
  } catch (err) {
    return { error: 'Lỗi kết nối máy chủ khi tạo đơn hàng: ' + err.message }
  }
}
