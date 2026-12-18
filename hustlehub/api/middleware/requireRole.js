const logger = require('../utils/logger');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    // refuses entry unless a verified identity carries a role that is explicitly allowed
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      logger.warn('access_control.denied', {
        userId: req.user ? req.user.id : null,
        role: req.user ? req.user.role : null,
        allowedRoles,
        method: req.method,
        path: req.originalUrl,
        ip: req.ip,
      });
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action.'
      });
    }
    next();
  };
}

module.exports = requireRole;