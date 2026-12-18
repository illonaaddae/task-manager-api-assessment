const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// Limits task creation per authenticated user (default: 60 requests per minute).
// Runs after authenticate, so req.user is set; the IP fallback only applies if
// the limiter is ever mounted without it.
const createTaskRateLimiter = ({ windowMs = 60 * 1000, limit = 60 } = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => (req.user ? `user:${req.user.id}` : ipKeyGenerator(req.ip)),
    message: { error: 'Too many tasks created, please try again later' }
  });

module.exports = { createTaskRateLimiter };
