const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  register,
  forgotPassword,
  verifyOtp,
  resetPassword,
} = require('../controllers/authController');
const { authenticateToken } = require('../middlewares/auth');

// Thông tin tài khoản người dùng
router.get('/profile', authenticateToken, getProfile);
router.patch('/profile', authenticateToken, updateProfile);

// Đăng ký tài khoản
router.post('/register', register);

// Quên mật khẩu & xác thực OTP
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOtp);
router.post('/reset-password', resetPassword);

module.exports = router;
