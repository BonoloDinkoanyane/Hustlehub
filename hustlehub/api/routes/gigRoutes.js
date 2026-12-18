const express = require('express');
const { body, param } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const requireRole = require('../middleware/requireRole');
const handleValidation = require('../middleware/handleValidation');
const { writeLimiter } = require('../middleware/rateLimiter');
const gigController = require('../controllers/gigController');

const router = express.Router();

// middleware is applied once at the top, 
// so that every route registered below requires a verified JWT
router.use(authMiddleware);

const NO_HTML = /^[^<>]*$/;

// .bail() stops the chain after a failure
const gigRules = [
  body('title')
    .isString().withMessage('Title must be text').bail()
    .trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 100 }).withMessage('Title must be 100 characters or fewer')
    .matches(NO_HTML).withMessage('Title must not contain < or >'),
  body('description')
    .isString().withMessage('Description must be text').bail()
    .trim().notEmpty().withMessage('Description is required')
    .isLength({ max: 1000 }).withMessage('Description must be a 1000 characters or less')
    .matches(NO_HTML).withMessage('Description must not contain < or >'),
  body('price').custom((value) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new Error('Price must be a non-negative number');
    }
    return true;
  }),
  body('category')
    .optional()
    .isString().withMessage('Category must be text').bail()
    .trim()
    .isLength({ max: 50 }).withMessage('Category must be 50 characters or fewer')
    .matches(NO_HTML).withMessage('Category must not contain < or >'),
];

// isMongoId rejects malformed ids with a clean 400 instead of 
// letting Mongoose throw an error
const idRule = [param('id').isMongoId().withMessage('Invalid gig id')];

router.get('/', gigController.listGigs);
router.get('/mine', requireRole('freelancer'), gigController.listMyGigs); // must be before '/:id', otherwise "mine" is read as an id
router.get('/:id', idRule, handleValidation, gigController.getGig);
router.post('/', requireRole('freelancer'), writeLimiter, gigRules, handleValidation, gigController.createGig);
router.put('/:id', requireRole('freelancer'), writeLimiter, idRule, gigRules, handleValidation, gigController.updateGig);
router.delete('/:id', requireRole('freelancer', 'admin'), writeLimiter, idRule, handleValidation, gigController.deleteGig);

module.exports = router;