// routes/bookings.js
// CRUD endpoints for the bookings table.

const express = require('express');
const db      = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/bookings
 * -----------------
 * Returns bookings. Customers only see their own; staff see all.
 *
 * Optional filters: ?user_id=&room_id=
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = `
      SELECT b.*, u.name AS customer_name, r.room_number, r.room_type, r.room_price
      FROM bookings b
      JOIN users u ON u.id = b.user_id
      JOIN rooms r ON r.id = b.room_id
    `;
    const params = [];
    const conditions = [];

    // Customers are restricted to their own bookings
    if (req.user.role_name === 'Customer') {
      conditions.push('b.user_id = ?');
      params.push(req.user.id);
    } else if (req.query.user_id) {
      conditions.push('b.user_id = ?');
      params.push(req.query.user_id);
    }

    if (req.query.room_id) {
      conditions.push('b.room_id = ?');
      params.push(req.query.room_id);
    }

    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY b.check_in_date DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('[GET /bookings]', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * GET /api/bookings/:id
 * ---------------------
 * Returns a single booking with room and customer details.
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT b.*, u.name AS customer_name, u.email AS customer_email,
              r.room_number, r.room_type, r.room_price
       FROM bookings b
       JOIN users u ON u.id = b.user_id
       JOIN rooms r ON r.id = b.room_id
       WHERE b.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'Booking not found.' });

    // Customers may only see their own bookings
    if (req.user.role_name === 'Customer' && rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * POST /api/bookings
 * ------------------
 * Creates a booking and marks the room unavailable.
 * Accessible by: all authenticated users (customers book for themselves;
 * staff may specify any user_id).
 *
 * Body: { user_id?, room_id, check_in_date, check_out_date }
 */
router.post('/', authenticateToken, async (req, res) => {
  let { user_id, room_id, check_in_date, check_out_date } = req.body;

  // Force customers to book under their own ID
  if (req.user.role_name === 'Customer') user_id = req.user.id;

  if (!room_id || !check_in_date || !check_out_date) {
    return res.status(400).json({ error: 'room_id, check_in_date, check_out_date are required.' });
  }

  try {
    // Verify room exists and is available
    const [room] = await db.query('SELECT * FROM rooms WHERE id = ?', [room_id]);
    if (room.length === 0) return res.status(404).json({ error: 'Room not found.' });
    if (!room[0].is_available) return res.status(409).json({ error: 'Room is not available.' });

    const booking_date = new Date().toISOString().split('T')[0];

    const [result] = await db.query(
      'INSERT INTO bookings (user_id, room_id, booking_date, check_in_date, check_out_date) VALUES (?,?,?,?,?)',
      [user_id, room_id, booking_date, check_in_date, check_out_date]
    );

    // Mark room as unavailable
    await db.query('UPDATE rooms SET is_available = FALSE WHERE id = ?', [room_id]);

    res.status(201).json({
      id: result.insertId,
      user_id, room_id, booking_date, check_in_date, check_out_date,
    });
  } catch (err) {
    console.error('[POST /bookings]', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/**
 * DELETE /api/bookings/:id
 * ------------------------
 * Cancels a booking and restores room availability.
 * Accessible by: Administrator, Hotel Manager, Receptionist, or the booking owner.
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Booking not found.' });

    const booking = rows[0];
    const allowedRoles = ['Administrator', 'Hotel Manager', 'Receptionist'];
    if (!allowedRoles.includes(req.user.role_name) && booking.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    await db.query('DELETE FROM bookings WHERE id = ?', [req.params.id]);
    await db.query('UPDATE rooms SET is_available = TRUE WHERE id = ?', [booking.room_id]);

    res.json({ message: 'Booking cancelled and room restored to available.' });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
