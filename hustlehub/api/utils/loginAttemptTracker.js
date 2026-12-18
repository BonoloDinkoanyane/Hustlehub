// tracks failed login attempts per account
// it complements the IP-based loginLimiter
// in the rateLimiter, preventing attackers from bypassing limits by rotating IP addresses
// Uses in-memory storage, so attempts reset on server restart and are not shared across
// multiple instances

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

// stores failed attempt counts and lockout expiry times, keyed by email
const attempts = new Map();

function isLocked(email) {
  // checks whether the account has an active lockout
  const entry = attempts.get(email);
  return Boolean(entry && entry.lockedUntil && entry.lockedUntil > Date.now());
}

function recordFailure(email) {
  // increments the failed login count for the account.
  const entry = attempts.get(email) || { count: 0, lockedUntil: null };
  entry.count += 1;

  // locks the account for 15 minutes after 5 failed attempts
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCKOUT_MS;
  }

  attempts.set(email, entry);
}

function clearAttempts(email) {
  // removes failed attempts after a successful login
  attempts.delete(email);
}

module.exports = { isLocked, recordFailure, clearAttempts };