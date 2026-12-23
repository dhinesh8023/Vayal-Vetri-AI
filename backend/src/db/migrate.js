import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { pool } from '../config/db.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const includeSeed = process.argv.includes('--seed');

async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const orderedMigrations = [
      {
        name: '001_phase1_schema.sql',
        filePath: path.join(__dirname, 'schema.sql'),
      },
      {
        name: '002_phase2_modernization.sql',
        filePath: path.join(__dirname, 'migrations', '002_phase2_modernization.sql'),
      },
    ];

    for (const mig of orderedMigrations) {
      const check = await client.query(
        `SELECT 1 FROM schema_migrations WHERE name = $1`,
        [mig.name]
      );

      if (check.rows.length === 0) {
        const sql = await fs.readFile(mig.filePath, 'utf8');
        await client.query('BEGIN');
        await client.query(sql);
        await client.query(`INSERT INTO schema_migrations (name) VALUES ($1)`, [mig.name]);
        await client.query('COMMIT');
        console.log(`Applied migration: ${mig.name}`);
      } else {
        console.log(`Migration already applied: ${mig.name}`);
      }
    }

    if (includeSeed) {
      const seedSql = await fs.readFile(path.join(__dirname, 'seed.sql'), 'utf8');
      await client.query('BEGIN');
      await client.query(seedSql);
      await client.query('COMMIT');
      console.log('Seed dataset applied.');
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();
