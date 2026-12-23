import { pool } from '../config/db.js';

export const notificationModel = {
  async listForUser(userId, { unreadOnly = false, limit = 30 } = {}, db = pool) {
    const conditions = ['user_id = $1'];
    if (unreadOnly) conditions.push('is_read = FALSE');

    const res = await db.query(
      `SELECT id, user_id, title, message, type, is_read, metadata, created_at
       FROM notifications
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    const unreadRes = await db.query(
      `SELECT COUNT(*)::int AS unread_count FROM notifications WHERE user_id = $1 AND is_read = FALSE`,
      [userId]
    );
    return {
      notifications: res.rows,
      unreadCount: unreadRes.rows[0]?.unread_count || 0,
    };
  },

  async create({ userId, title, message, type = 'system', metadata = null }, db = pool) {
    const res = await db.query(
      `INSERT INTO notifications (user_id, title, message, type, metadata)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, title, message, type, metadata ? JSON.stringify(metadata) : null]
    );
    return res.rows[0];
  },

  async markRead(notificationId, userId, db = pool) {
    const res = await db.query(
      `UPDATE notifications SET is_read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [notificationId, userId]
    );
    return res.rows[0] || null;
  },

  async markAllRead(userId, db = pool) {
    const res = await db.query(
      `UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE`,
      [userId]
    );
    return res.rowCount || 0;
  },

  async remove(notificationId, userId, db = pool) {
    const res = await db.query(
      `DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id`,
      [notificationId, userId]
    );
    return res.rows[0] || null;
  },
};
