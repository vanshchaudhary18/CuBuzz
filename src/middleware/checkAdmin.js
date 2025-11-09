const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'keyboardcat';

/**
 * Middleware to check if user has admin role
 * Must be used after verifyToken middleware
 */
function checkAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }

  return next();
}

/**
 * Middleware to check if user has moderator or admin role
 */
function checkModerator(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }

  if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
    return res.status(403).json({ message: 'Moderator or admin access required' });
  }

  return next();
}

module.exports = { checkAdmin, checkModerator };
