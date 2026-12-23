import { notificationService } from '../services/notificationService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const notificationController = {
  async list(req, res) {
    const unreadOnly = req.query.unreadOnly === 'true';
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    const result = await notificationService.list(req.user.id, { unreadOnly, limit });
    return sendSuccess(res, {
      data: { notifications: result.notifications },
      meta: { unreadCount: result.unreadCount },
    });
  },

  async create(req, res) {
    const targetUserId = req.body.userId ? Number(req.body.userId) : req.user.id;
    const notification = await notificationService.send(targetUserId, req.body);
    return sendSuccess(res, {
      status: 201,
      message: 'Notification created.',
      data: { notification },
    });
  },

  async markRead(req, res) {
    const notification = await notificationService.markRead(Number(req.params.id), req.user.id);
    return sendSuccess(res, {
      message: 'Notification marked as read.',
      data: { notification },
    });
  },

  async markAllRead(req, res) {
    const result = await notificationService.markAllRead(req.user.id);
    return sendSuccess(res, {
      message: 'All notifications marked as read.',
      data: result,
    });
  },

  async remove(req, res) {
    await notificationService.remove(Number(req.params.id), req.user.id);
    return sendSuccess(res, {
      message: 'Notification deleted.',
      data: { deleted: true },
    });
  },
};
