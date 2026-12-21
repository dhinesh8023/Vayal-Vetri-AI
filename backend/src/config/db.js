import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const isProd = process.env.NODE_ENV === 'production';
const useSsl = process.env.DB_SSL === 'true' || isProd;

if (isProd && !process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required in production');
}

export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/vayalvetri_ai',
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
});

export async function checkDbConnection() {
  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    return { connected: true };
  } catch (error) {
    return { connected: false, error: error.message };
  }
}
