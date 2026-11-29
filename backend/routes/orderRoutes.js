const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrders,
  getOrderById,
  confirmPayment,
  expireOrder,
} = require('../controllers/orderController');
const { authenticateToken, optionalAuth } = require('../middlewares/auth');
const { requireAdmin } = require('../middlewares/requireAdmin');

// Màn hình 06: Tạo đơn hàng (Nút mua hàng)
router.post('/', optionalAuth, createOrder);

// Màn hình 09: Danh sách đơn hàng cá nhân
router.get('/', authenticateToken, getOrders);

// Màn hình 07 & 08: Chi tiết đơn hàng & hóa đơn kết quả
router.get('/:id', optionalAuth, getOrderById);

// Màn hình 07: Xác nhận thanh toán (Mock / Demo / Sandbox SePay)
router.post('/:id/pay', authenticateToken, requireAdmin, confirmPayment);
router.post('/:id/confirm-payment', authenticateToken, requireAdmin, confirmPayment);

// Màn hình 07: Đánh dấu đơn hàng hết hạn
router.post('/:id/expire', authenticateToken, expireOrder);

module.exports = router;
