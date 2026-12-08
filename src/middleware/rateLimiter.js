const { rateLimit } = require('express-rate-limit');

// Limits task creation per client IP (default: 60 requests per minute)
const createTaskRateLimiter = ({ windowMs = 60 * 1000, limit = 60 } = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many tasks created, please try again later' }
  });

module.exports = { createTaskRateLimiter };
