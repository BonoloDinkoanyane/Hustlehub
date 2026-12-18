const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter');

// Each array item is a rule
// they're ran before the controller executes
const registerValidationRules = [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .isLength({ max: 72 }).withMessage('Password must be 72 characters or fewer')
    .matches(/\d/).withMessage('Password must contain a number')
    .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter'),
  body('role').optional().isIn(['client', 'freelancer']).withMessage('Invalid account role'),
];

const loginValidationRules = [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

router.post('/register', registerLimiter,registerValidationRules, authController.register);
router.post('/login', loginLimiter, loginValidationRules, authController.login);

// authMiddleware runs first here, and if the token is missing or invalid, 
// authController.getCurrentUser never executes.
router.get('/me', authMiddleware, authController.getCurrentUser);

module.exports = router;