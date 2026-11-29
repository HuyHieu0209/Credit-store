const express = require('express');
const router = express.Router();
const { getPackages, getPackageById } = require('../controllers/packageController');

// Màn hình 05: Danh sách gói credit (Storefront)
router.get('/', getPackages);

// Màn hình 06: Chi tiết gói credit
router.get('/:id', getPackageById);

module.exports = router;
