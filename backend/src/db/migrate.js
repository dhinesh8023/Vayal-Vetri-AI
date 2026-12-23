import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { pool } from '../config/db.js';
import { applyPendingMigrations } from './ensureMigrations.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const includeSeed = process.argv.includes('--seed');

async function runMigrations() {
  try {
    const applied = await applyPendingMigrations();
    if (applied.length > 0) {
      console.log(`Applied migrations: ${applied.join(', ')}`);
    } else {
      console.log('All migrations are already up to date.');
    }

    if (includeSeed) {
      const client = await pool.connect();
      try {
        const seedSql = await fs.readFile(path.join(__dirname, 'seed.sql'), 'utf8');
        await client.query('BEGIN');
        await client.query(seedSql);
        await client.query('COMMIT');
        console.log('Seed dataset applied.');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigrations();
