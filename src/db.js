require('./env');
const { Pool } = require('pg');

// Azure Database for PostgreSQL Flexible Server mewajibkan TLS (Tantangan K03).
// Lokal/Docker (DB_SSL tidak di-set) tetap tanpa TLS seperti sebelumnya.
const useSsl =
  process.env.DB_SSL === 'true' || process.env.PGSSLMODE === 'require';

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432', 10),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

async function query(text, params) {
  const res = await pool.query(text, params);
  return res;
}

async function getClient() {
  return pool.connect();
}

async function checkConnection() {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    console.error('Database connection check failed:', err.message);
    return false;
  }
}

module.exports = {
  query,
  getClient,
  checkConnection,
  pool,
};