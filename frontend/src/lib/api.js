/**
 * Giao tiếp với backend Express server (chạy tại http://localhost:4000)
 */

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

export async function syncUserProfile(token) {
  try {
    const res = await fetch('/api/auth/sync-profile', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })
    const data = await res.json()
    if (!res.ok) {
      return { error: data.error }
    }
    return { data: data.profile, error: null }
  } catch (err) {
    return { error: err.message }
  }
}
