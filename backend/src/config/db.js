import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
const useSsl = process.env.DB_SSL === 'true' || isProd;
const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);

export const pool = hasDatabaseUrl
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30000,
    })
  : !isProd
  ? new Pool({
      connectionString: 'postgresql://postgres:postgres@localhost:5432/vayalvetri_ai',
      ssl: false,
      max: 10,
      idleTimeoutMillis: 30000,
    })
  : {
      async connect() {
        throw new Error('DATABASE_URL environment variable is not configured.');
      },
      async query() {
        throw new Error('DATABASE_URL environment variable is not configured.');
      },
    };

export async function checkDbConnection() {
  if (isProd && !hasDatabaseUrl) {
    return { connected: false, error: 'DATABASE_URL is not configured.' };
  }
  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    return { connected: true };
  } catch (error) {
    return { connected: false, error: error.message };
  }
}
