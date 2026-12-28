import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pendingPromise = null;

export const ORDERED_MIGRATIONS = [
  {
    name: '001_phase1_schema.sql',
    filePath: path.join(__dirname, 'schema.sql'),
  },
  {
    name: '002_phase2_modernization.sql',
    filePath: path.join(__dirname, 'migrations', '002_phase2_modernization.sql'),
  },
  {
    name: '003_phase4_smart_farming.sql',
    filePath: path.join(__dirname, 'migrations', '003_phase4_smart_farming.sql'),
  },
  {
    name: '004_phase6_marketplace.sql',
    filePath: path.join(__dirname, 'migrations', '004_phase6_marketplace.sql'),
  },
  {
    name: '005_phase8_farmer_services.sql',
    filePath: path.join(__dirname, 'migrations', '005_phase8_farmer_services.sql'),
  },
];

/**
 * Ensures pending SQL migrations (002 & 003) are applied idempotently
 * to the connected PostgreSQL database.
 */
export async function applyPendingMigrations({ onlyNames } = {}) {
  const client = await pool.connect();
  const applied = [];

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const targets = onlyNames
      ? ORDERED_MIGRATIONS.filter((m) => onlyNames.includes(m.name))
      : ORDERED_MIGRATIONS;

    for (const mig of targets) {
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
        applied.push(mig.name);
      }
    }
    return applied;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Express middleware ensuring Phase 2 and Phase 4 schema tables exist in live
 * deployments even before a manual CLI migrate invocation. Skipped in unit tests.
 */
export function ensurePhase2Middleware(_req, _res, next) {
  if (
    process.env.NODE_TEST_CONTEXT ||
    (!process.env.DATABASE_URL && process.env.NODE_ENV === 'production')
  ) {
    return next();
  }

  if (!pendingPromise) {
    pendingPromise = applyPendingMigrations({
      onlyNames: [
        '002_phase2_modernization.sql',
        '003_phase4_smart_farming.sql',
        '004_phase6_marketplace.sql',
        '005_phase8_farmer_services.sql',
      ],
    }).catch((err) => {
      pendingPromise = null;
      throw err;
    });
  }

  pendingPromise.then(() => next()).catch((err) => next(err));
}
