// routes/supplies.js
// CRUD endpoints for the supplies (inventory) table.

const express = require('express');
const db      = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/supplies
 * -----------------
 * Returns all supplies with supplier name.
 * Accessible by: Administrator, Hotel Manager, Supplier.
 */
router.get('/', authenticateToken,
  authorizeRoles('Administrator', 'Hotel Manager', 'Supplier'),
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT s.*, u.name AS supplier_name
         FROM supplies s
         JOIN users u ON u.id = s.supplier_id
         ORDER BY s.id`
      );
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

/**
 * GET /api/supplies/:id
 * ---------------------
 * Returns a single supply item.
 */
router.get('/:id', authenticateToken,
  authorizeRoles('Administrator', 'Hotel Manager', 'Supplier'),
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT s.*, u.name AS supplier_name FROM supplies s
         JOIN users u ON u.id = s.supplier_id WHERE s.id = ?`,
        [req.params.id]
      );
      if (rows.length === 0) return res.status(404).json({ error: 'Supply not found.' });
      res.json(rows[0]);
    } catch (err) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

/**
 * POST /api/supplies
 * ------------------
 * Creates a new supply entry.
 * Accessible by: Supplier (uses own id), Administrator, Hotel Manager.
 *
 * Body: { name, quantity, supplier_id? }
 */
router.post('/', authenticateToken,
  authorizeRoles('Administrator', 'Hotel Manager', 'Supplier'),
  async (req, res) => {
    let { name, quantity, supplier_id } = req.body;

    if (req.user.role_name === 'Supplier') supplier_id = req.user.id;

    if (!name || quantity === undefined || !supplier_id) {
      return res.status(400).json({ error: 'name, quantity and supplier_id are required.' });
    }

    try {
      const [result] = await db.query(
        'INSERT INTO supplies (name, quantity, supplier_id) VALUES (?, ?, ?)',
        [name, quantity, supplier_id]
      );
      res.status(201).json({ id: result.insertId, name, quantity, supplier_id });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

/**
 * PUT /api/supplies/:id
 * ---------------------
 * Updates a supply item.
 * Accessible by: Administrator, Hotel Manager.
 */
router.put('/:id', authenticateToken,
  authorizeRoles('Administrator', 'Hotel Manager'),
  async (req, res) => {
    const { name, quantity, supplier_id } = req.body;
    try {
      const [result] = await db.query(
        'UPDATE supplies SET name=?, quantity=?, supplier_id=? WHERE id=?',
        [name, quantity, supplier_id, req.params.id]
      );
      if (result.affectedRows === 0) return res.status(404).json({ error: 'Supply not found.' });
      res.json({ message: 'Supply updated.' });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

/**
 * DELETE /api/supplies/:id
 * ------------------------
 * Deletes a supply item. Restricted to: Administrator.
 */
router.delete('/:id', authenticateToken, authorizeRoles('Administrator'), async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM supplies WHERE id=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Supply not found.' });
    res.json({ message: 'Supply deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
