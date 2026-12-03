const express = require('express');
const router = express.Router();

const packageRoutes = require('./packageRoutes');
const orderRoutes = require('./orderRoutes');
const authRoutes = require('./authRoutes');
const transactionRoutes = require('./transactionRoutes');
const sepayRoutes = require('./sepayRoutes');
const adminRoutes = require('./adminRoutes');

// API Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Credit-store backend is running.' });
});

// Gắn các route chức năng
router.use('/packages', packageRoutes);
router.use('/orders', orderRoutes);
router.use('/auth', authRoutes);
router.use('/transactions', transactionRoutes);
router.use('/sepay', sepayRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
