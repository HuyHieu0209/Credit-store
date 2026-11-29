const express = require('express');
const router = express.Router();
const {
  getAdminOverview,
  createPackage,
  updatePackage,
  togglePackage,
  adjustUserCredits,
  approveOrder,
  cancelOrder,
} = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middlewares/auth');

// Toàn bộ các route dưới đây bắt buộc phải đăng nhập và có role = 'admin'
router.use(authenticateToken, requireAdmin);

// Màn hình 10: Dashboard tổng quan
router.get('/overview', getAdminOverview);

// Màn hình 11: Quản lý sản phẩm (gói credit)
router.post('/packages', createPackage);
router.patch('/packages/:id', updatePackage);
router.post('/packages/:id/toggle', togglePackage);

// Màn hình 12: Quản lý người dùng & điều chỉnh credit
router.post('/users/:userId/credits', adjustUserCredits);

// Màn hình 13: Giao dịch & doanh thu (duyệt thu, hủy đơn)
router.post('/orders/:orderId/approve', approveOrder);
router.post('/orders/:orderId/cancel', cancelOrder);

module.exports = router;
