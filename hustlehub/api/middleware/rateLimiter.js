const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

// rate limiter factory so that every limiter returns the same JSON error shape as the rest of the API.
function createLimiter({ windowMs, max, message, skipSuccessfulRequests = false }) {
  return rateLimit({
    windowMs,
    max,
    skipSuccessfulRequests,
    standardHeaders: true, // Sends RateLimit-* headers so clients can see limit, remaining, and reset time 
    legacyHeaders: false, // Omits the deprecated X-RateLimit-* headers in favour of the standardised set (Express Rate Limit, n.d.)
    handler: (req, res) => {
      logger.warn('rate_limit.exceeded', { ip: req.ip, path: req.originalUrl });
      res.status(429).json({ success: false, message });
    },
  });
}

// baseline limiter for the whole API
// blunts scraping tools without getting in the way of normal traffic
// route-specific limiters handle the sensitive endpoints with tighter rules
const globalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests. Please try again in 15 minutes.',
});

// throttling failed login attempts is a recommended control against brute-force
// and credential-guessing attacks, since an attacker without a limit can simply
// keep testing passwords against an account (OWASP, n.d.)
// only failed attempts count toward the limit here 
const loginLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true, // skips successful requests
  message: 'Too many failed login attempts. Please try again in 15 minutes.',
});

// registration abuse is mass account creation, not repeated failed attempts, so
// every call counts here
const registerLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Too many sign-up attempts. Please try again in an hour.',
});

const bookingLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many booking requests. Please try again in 15 minutes.',
});

// covers gig create/update/delete 
// separated from bookingLimiter because a user editing several gig
// listings in a row should not be capped by the booking threshold
const writeLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many changes in a short time. Please try again in 15 minutes.',
});

module.exports = { globalLimiter, loginLimiter, registerLimiter, bookingLimiter, writeLimiter };

/*
 * References
 *
 * Express Rate Limit, n.d. express-rate-limit. [online] Available at:
 * <https://www.npmjs.com/package/express-rate-limit> 
 * [Accessed 8 October 2026]
 *
 * OWASP, n.d. Authentication Cheat Sheet. [online] Available at:
 * <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>
 * [Accessed 8 October 2026]
 */