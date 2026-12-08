const crypto = require('crypto');
const logger = require('../utils/logger');

// API_KEYS format: "userId:key,otherUser:otherKey"
const parseApiKeys = (raw = process.env.API_KEYS || '') => {
  return raw
    .split(',')
    .map(entry => entry.trim())
    .filter(Boolean)
    .map(entry => {
      const sep = entry.indexOf(':');
      if (sep <= 0 || sep === entry.length - 1) return null;
      return { userId: entry.slice(0, sep).trim(), key: entry.slice(sep + 1).trim() };
    })
    .filter(entry => entry && entry.userId && entry.key);
};

const hash = (value) => crypto.createHash('sha256').update(value).digest();

const findUserForToken = (token) => {
  const tokenHash = hash(token);
  let match = null;
  for (const { userId, key } of parseApiKeys()) {
    if (crypto.timingSafeEqual(tokenHash, hash(key)) && match === null) match = userId;
  }
  return match;
};

const authenticate = (req, res, next) => {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    logger.warn('Missing or malformed credentials', { path: req.path });
    return res.status(401).set('WWW-Authenticate', 'Bearer').json({ error: 'Unauthorized' });
  }

  const userId = findUserForToken(token);
  if (!userId) {
    logger.warn('Invalid credentials', { path: req.path });
    return res.status(401).set('WWW-Authenticate', 'Bearer').json({ error: 'Unauthorized' });
  }

  req.user = { id: userId };
  next();
};

module.exports = { authenticate, parseApiKeys };
