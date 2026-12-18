const { validationResult } = require('express-validator');

// shared validation check so each route doesn't repeat it, 
// with the same JSON error shape as the rest of the API
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
        success: false, 
        errors: errors.array().map((e) => e.msg) 
    });
  }
  next();
}

module.exports = handleValidation;