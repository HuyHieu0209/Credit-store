const express = require('express');
const router = express.Router();

const packageRoutes = require('./packageRoutes');
const orderRoutes = require('./orderRoutes');
const authRoutes = require('./authRoutes');
const sepayRoutes = require('./sepayRoutes');

// API Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Credit-store backend is running.' });
});

// Gắn các route chức năng cho thanh toán và đơn hàng
router.use('/packages', packageRoutes);
router.use('/orders', orderRoutes);
router.use('/auth', authRoutes);
router.use('/sepay', sepayRoutes);

module.exports = router;
