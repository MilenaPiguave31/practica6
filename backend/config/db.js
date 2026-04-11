// config/db.js
// Establishes a MySQL connection pool using mysql2/promise.
// All environment variables are loaded from the root .env file.

const mysql = require('mysql2/promise');

/**
 * MySQL connection pool.
 * Using a pool (not a single connection) allows the application
 * to handle concurrent requests efficiently without blocking.
 *
 * Pool configuration:
 * - connectionLimit: maximum simultaneous connections (default: 10)
 * - waitForConnections: queue requests when pool is full (default: true)
 * - queueLimit: 0 = unlimited queued requests
 */
const pool = mysql.createPool({
  host:             process.env.DB_HOST     || 'localhost',
  port:             parseInt(process.env.DB_PORT || '3306'),
  user:             process.env.DB_USER     || 'root',
  password:         process.env.DB_PASSWORD || '',
  database:         process.env.DB_NAME     || 'grand_azure_pms',
  waitForConnections: true,
  connectionLimit:  10,
  queueLimit:       0,
  charset:          'utf8mb4',
});

/**
 * Verifies that the pool can acquire a connection on startup.
 * Logs a success message or exits the process on failure.
 */
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('[DB] Connected to MySQL –', process.env.DB_NAME);
    conn.release();
  } catch (err) {
    console.error('[DB] Connection failed:', err.message);
    process.exit(1);
  }
}

testConnection();

module.exports = pool;
