// routes/users.js
// User management endpoints.

const express = require('express');
const bcrypt  = require('bcrypt');
const db      = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/users
 * --------------
 * Returns all users (without password hashes).
 * Restricted to: Administrator, Hotel Manager.
 */
router.get('/', authenticateToken, authorizeRoles('Administrator', 'Hotel Manager'), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.role_id, r.name AS role_name
       FROM users u JOIN roles r ON r.id = u.role_id
       ORDER BY u.id`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * GET /api/users/me
 * -----------------
 * Returns the calling user's own profile.
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.role_id, r.name AS role_name
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.id = ?`,
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * GET /api/users/:id
 * ------------------
 * Returns a single user. Restricted to Administrator.
 */
router.get('/:id', authenticateToken, authorizeRoles('Administrator'), async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.role_id, r.name AS role_name
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * PUT /api/users/:id
 * ------------------
 * Updates a user's name, email, or role. Restricted to: Administrator.
 * Body: { name?, email?, role_id? }
 */
router.put('/:id', authenticateToken, authorizeRoles('Administrator'), async (req, res) => {
  const { name, email, role_id } = req.body;
  try {
    const [result] = await db.query(
      'UPDATE users SET name=?, email=?, role_id=? WHERE id=?',
      [name, email, role_id, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'User not found.' });
    res.json({ message: 'User updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * DELETE /api/users/:id
 * ---------------------
 * Deletes a user. Restricted to: Administrator.
 */
router.delete('/:id', authenticateToken, authorizeRoles('Administrator'), async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM users WHERE id=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'User not found.' });
    res.json({ message: 'User deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
