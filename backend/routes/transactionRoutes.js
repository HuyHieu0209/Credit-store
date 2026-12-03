const express = require('express');
const router = express.Router();
const { getTransactions } = require('../controllers/transactionController');
const { authenticateToken } = require('../middlewares/auth');

// Màn hình 09: Sổ cái biến động credit
router.get('/', authenticateToken, getTransactions);

module.exports = router;
