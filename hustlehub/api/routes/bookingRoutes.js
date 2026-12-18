const express = require('express');
const { body } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/requireRole');
const handleValidation = require('../middleware/handleValidation');
const { bookingLimiter } = require('../middleware/rateLimiter');
const bookingController = require('../controllers/bookingController');

const router = express.Router();

// middleware is applied once at the top, 
// so that every route registered below requires a verified JWT
router.use(authMiddleware);

// .bail() stops the chain once a check has failed.
const bookingRules = [
  body('gigId').isString().withMessage('gigId must be text').bail().isMongoId().withMessage('Invalid gig id'),
];

// booking limiter sits before validation so spam still counts to the limit
router.post('/', requireRole('client'), bookingLimiter, bookingRules, handleValidation, bookingController.createBooking);
router.get('/', requireRole('client', 'freelancer', 'admin'), bookingController.listBookings);

module.exports = router;