const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Middleware to authenticate API requests
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      available: false 
    });
  }

  jwt.verify(token, config.jwtSecret, (err, user) => {
    if (err) {
      return res.status(403).json({ 
        error: 'Invalid or expired token',
        available: false 
      });
    }
    req.user = user;
    next();
  });
};

/**
 * Middleware to authenticate API key
 */
const authenticateApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({ 
      error: 'API key required',
      available: false 
    });
  }

  if (apiKey !== config.apiKey) {
    return res.status(403).json({ 
      error: 'Invalid API key',
      available: false 
    });
  }

  next();
};

/**
 * Optional authentication middleware
 */
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    jwt.verify(token, config.jwtSecret, (err, user) => {
      if (!err) {
        req.user = user;
      }
    });
  }

  next();
};

module.exports = {
  authenticateToken,
  authenticateApiKey,
  optionalAuth,
};
