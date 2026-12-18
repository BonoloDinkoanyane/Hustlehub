const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/requireRole');
const adminController = require('../controllers/adminController');

const router = express.Router();

// the whole router is admin-only
router.use(authMiddleware, requireRole('admin'));

router.get('/users', adminController.listUsers);

module.exports = router;