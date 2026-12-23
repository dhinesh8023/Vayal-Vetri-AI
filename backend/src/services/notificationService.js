import { pool } from '../config/db.js';
import { notificationModel } from '../models/notificationModel.js';
import { AppError } from '../utils/apiResponse.js';

export const notificationService = {
  async list(userId, options, db = pool) {
    return notificationModel.listForUser(userId, options, db);
  },

  async send(userId, { title, message, type = 'system', metadata }, db = pool) {
    return notificationModel.create({ userId, title, message, type, metadata }, db);
  },

  async markRead(notificationId, userId, db = pool) {
    const updated = await notificationModel.markRead(notificationId, userId, db);
    if (!updated) {
      throw new AppError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
    }
    return updated;
  },

  async markAllRead(userId, db = pool) {
    const updatedCount = await notificationModel.markAllRead(userId, db);
    return { updatedCount };
  },

  async remove(notificationId, userId, db = pool) {
    const deleted = await notificationModel.remove(notificationId, userId, db);
    if (!deleted) {
      throw new AppError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
    }
    return deleted;
  },
};
