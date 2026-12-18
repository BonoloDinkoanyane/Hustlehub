const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/requireRole');
const transactionController = require('../controllers/transactionController');

const router = express.Router();

// every route below requires a verified JWT.
router.use(authMiddleware);

router.get('/income', requireRole('freelancer'), transactionController.getIncome);
router.get('/', requireRole('client', 'freelancer', 'admin'), transactionController.listTransactions);

module.exports = router;