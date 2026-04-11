// server.js
// Grand Azure PMS – Express application entry point.
// Mounts all API routes and serves static frontend files.

require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const path    = require('path');

// Route modules
const authRoutes     = require('./routes/auth');
const usersRoutes    = require('./routes/users');
const roomsRoutes    = require('./routes/rooms');
const bookingsRoutes = require('./routes/bookings');
const suppliesRoutes = require('./routes/supplies');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend (HTML screens from /frontend/views)
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ── API Routes ───────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/users',    usersRoutes);
app.use('/api/rooms',    roomsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/supplies', suppliesRoutes);

// ── Health Check ─────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Catch-all: serve frontend SPA ────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// ── Global error handler ─────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err);
  res.status(500).json({ error: 'Internal server error.' });
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[Server] Grand Azure PMS running on http://localhost:${PORT}`);
});

module.exports = app;
