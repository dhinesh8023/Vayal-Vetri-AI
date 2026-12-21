import { pool } from '../config/db.js';

const recentLogs = [];
const MAX_IN_MEMORY_LOGS = 100;

export async function recordSystemEvent({ level = 'info', category = 'system', message, details = null }) {
  const entry = {
    level,
    category,
    message,
    details,
    created_at: new Date().toISOString(),
  };

  recentLogs.unshift(entry);
  if (recentLogs.length > MAX_IN_MEMORY_LOGS) {
    recentLogs.pop();
  }

  try {
    await pool.query(
      `INSERT INTO system_logs (level, category, message, details) VALUES ($1, $2, $3, $4)`,
      [level, category, message, details ? JSON.stringify(details) : null]
    );
  } catch {
    // Keep in-memory log when database is offline
  }
}

export async function getRecentSystemLogs(limit = 30) {
  try {
    const res = await pool.query(
      `SELECT id, level, category, message, details, created_at
       FROM system_logs
       ORDER BY created_at DESC
       LIMIT $1`,
      [limit]
    );
    return res.rows;
  } catch {
    return recentLogs.slice(0, limit);
  }
}
