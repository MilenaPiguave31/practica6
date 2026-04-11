// middleware/auth.js
// JWT-based authentication & role-based authorization middleware.

const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'grand_azure_secret_key_change_in_production';

/**
 * authenticateToken
 * -----------------
 * Express middleware that validates the Bearer JWT sent in the
 * Authorization header. On success it attaches the decoded payload
 * to `req.user` so downstream handlers can read the caller's id and role.
 *
 * @param {Request}  req
 * @param {Response} res
 * @param {Function} next
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // 'Bearer <token>'

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded; // { id, name, email, role_id, role_name }
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }
}

/**
 * authorizeRoles
 * --------------
 * Factory that returns an Express middleware restricting access to
 * users whose role name is included in the `allowedRoles` array.
 *
 * Usage:
 *   router.get('/admin-only', authenticateToken, authorizeRoles('Administrator'), handler)
 *
 * @param  {...string} allowedRoles  Role names permitted to access the route.
 * @returns {Function}               Express middleware function.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role_name)) {
      return res.status(403).json({
        error: `Access denied. Required roles: ${allowedRoles.join(', ')}.`,
      });
    }
    next();
  };
}

/**
 * generateToken
 * -------------
 * Creates a signed JWT valid for 24 hours.
 *
 * @param  {Object} payload   Data to embed (user id, role, etc.).
 * @returns {string}           Signed JWT string.
 */
function generateToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: '24h' });
}

module.exports = { authenticateToken, authorizeRoles, generateToken };
