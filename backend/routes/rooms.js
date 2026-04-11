// routes/rooms.js
// CRUD endpoints for the rooms table.

const express = require('express');
const db      = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/rooms
 * --------------
 * Returns all rooms. Optional query param: ?available=true|false
 *
 * Accessible by: all authenticated users.
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query  = 'SELECT * FROM rooms';
    const params = [];

    if (req.query.available !== undefined) {
      query += ' WHERE is_available = ?';
      params.push(req.query.available === 'true' ? 1 : 0);
    }

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('[GET /rooms]', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * GET /api/rooms/:id
 * ------------------
 * Returns a single room by primary key.
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Room not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * POST /api/rooms
 * ---------------
 * Creates a new room.
 * Restricted to: Administrator, Hotel Manager.
 *
 * Body: { room_number, room_type, room_price, is_available? }
 */
router.post('/', authenticateToken, authorizeRoles('Administrator', 'Hotel Manager'), async (req, res) => {
  const { room_number, room_type, room_price, is_available = true } = req.body;

  if (!room_number || !room_type || !room_price) {
    return res.status(400).json({ error: 'room_number, room_type and room_price are required.' });
  }

  try {
    const [result] = await db.query(
      'INSERT INTO rooms (room_number, room_type, room_price, is_available) VALUES (?, ?, ?, ?)',
      [room_number, room_type, room_price, is_available]
    );
    res.status(201).json({ id: result.insertId, room_number, room_type, room_price, is_available });
  } catch (err) {
    console.error('[POST /rooms]', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * PUT /api/rooms/:id
 * ------------------
 * Updates an existing room (full replacement).
 * Restricted to: Administrator, Hotel Manager.
 */
router.put('/:id', authenticateToken, authorizeRoles('Administrator', 'Hotel Manager'), async (req, res) => {
  const { room_number, room_type, room_price, is_available } = req.body;
  try {
    const [result] = await db.query(
      'UPDATE rooms SET room_number=?, room_type=?, room_price=?, is_available=? WHERE id=?',
      [room_number, room_type, room_price, is_available, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Room not found.' });
    res.json({ message: 'Room updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * PATCH /api/rooms/:id/availability
 * -----------------------------------
 * Toggles or sets the availability of a room.
 * Restricted to: Administrator, Hotel Manager, Receptionist.
 *
 * Body: { is_available: true | false }
 */
router.patch('/:id/availability', authenticateToken,
  authorizeRoles('Administrator', 'Hotel Manager', 'Receptionist'),
  async (req, res) => {
    const { is_available } = req.body;
    try {
      await db.query('UPDATE rooms SET is_available=? WHERE id=?', [is_available, req.params.id]);
      res.json({ message: `Room availability set to ${is_available}.` });
    } catch (err) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  }
);

/**
 * DELETE /api/rooms/:id
 * ---------------------
 * Deletes a room (only if it has no associated bookings).
 * Restricted to: Administrator.
 */
router.delete('/:id', authenticateToken, authorizeRoles('Administrator'), async (req, res) => {
  try {
    const [bookings] = await db.query('SELECT id FROM bookings WHERE room_id=? LIMIT 1', [req.params.id]);
    if (bookings.length > 0) {
      return res.status(409).json({ error: 'Cannot delete room with existing bookings.' });
    }
    const [result] = await db.query('DELETE FROM rooms WHERE id=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Room not found.' });
    res.json({ message: 'Room deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
