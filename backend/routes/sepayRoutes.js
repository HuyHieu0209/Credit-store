const express = require('express');
const router = express.Router();
const { handleSepayWebhook } = require('../controllers/sepayController');

// Webhook tự động nhận thông báo biến động số dư từ SePay
router.post('/webhook', handleSepayWebhook);

module.exports = router;
