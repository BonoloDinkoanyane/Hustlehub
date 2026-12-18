const logger = require('../utils/logger');


function errorHandler(err, req, res, _next) {
  const statusCode = (err.statusCode || err.status) >= 400 ? (err.statusCode || err.status) : 500;

  const log = statusCode >= 500 ? logger.error : logger.warn;
  
  log('http.error', {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    message: err.message,
    ip: req.ip,
  });

  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? 'An unexpected error occurred.' : err.message,
  });
}

module.exports = errorHandler;