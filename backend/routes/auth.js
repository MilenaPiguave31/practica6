// routes/auth.js
// Authentication endpoints: register and login.

const express  = require('express');
const bcrypt   = require('bcrypt');
const db       = require('../config/db');
const { generateToken } = require('../middleware/auth');

const router = express.Router();
const SALT_ROUNDS = 10;

/**
 * POST /api/auth/register
 * -----------------------
 * Registers a new user. By default assigns role 'Customer' (id=4).
 *
 * Request body:
 *   { name, email, password, role_id? }
 *
 * Response 201:
 *   { message, user: { id, name, email, role_id } }
 *
 * Errors:
 *   400 – missing fields
 *   409 – email already registered
 */
router.post('/register', async (req, res) => {
  const { name, email, password, role_id = 4 } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required.' });
  }

  try {
    // Check for duplicate email
    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await db.query(
      'INSERT INTO users (name, email, password, role_id) VALUES (?, ?, ?, ?)',
      [name, email, hash, role_id]
    );

    res.status(201).json({
      message: 'User registered successfully.',
      user: { id: result.insertId, name, email, role_id },
    });
  } catch (err) {
    console.error('[POST /register]', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * POST /api/auth/login
 * --------------------
 * Authenticates a user and returns a signed JWT.
 *
 * Request body:
 *   { email, password }
 *
 * Response 200:
 *   { token, user: { id, name, email, role_id, role_name } }
 *
 * Errors:
 *   400 – missing fields
 *   401 – invalid credentials
 */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required.' });
  }

  try {
    const [rows] = await db.query(
      `SELECT u.id, u.name, u.email, u.password, u.role_id, r.name AS role_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = ?`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken({
      id:        user.id,
      name:      user.name,
      email:     user.email,
      role_id:   user.role_id,
      role_name: user.role_name,
    });

    res.json({
      token,
      user: {
        id:        user.id,
        name:      user.name,
        email:     user.email,
        role_id:   user.role_id,
        role_name: user.role_name,
      },
    });
  } catch (err) {
    console.error('[POST /login]', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
