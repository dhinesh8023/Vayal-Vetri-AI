import { orderService } from '../services/orderService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const orderController = {
  async createOrder(req, res) {
    const order = await orderService.createOrder({
      buyerId: req.user.id,
      ...req.body,
    });
    return sendSuccess(res, {
      status: 201,
      message: 'Order placed successfully.',
      data: { order },
    });
  },

  async listOrders(req, res) {
    const orders = await orderService.listOrdersForUser(req.user, {
      status: req.query.status,
    });
    return sendSuccess(res, {
      data: { orders },
      meta: { count: orders.length },
    });
  },

  async getOrder(req, res) {
    const order = await orderService.getOrderDetail(Number(req.params.id), req.user);
    return sendSuccess(res, { data: { order } });
  },

  async updateStatus(req, res) {
    const order = await orderService.transitionStatus({
      orderId: Number(req.params.id),
      nextStatus: req.body.status,
      actor: req.user,
      note: req.body.note,
      reason: req.body.reason,
    });
    return sendSuccess(res, {
      message: `Order status updated to ${order.status}.`,
      data: { order },
    });
  },

  async recordPayment(req, res) {
    const payment = await orderService.recordPayment({
      orderId: Number(req.params.id),
      payer: req.user,
      method: req.body.method,
      referenceId: req.body.referenceId,
      notes: req.body.notes,
    });
    return sendSuccess(res, {
      status: 201,
      message: 'Payment details recorded.',
      data: { payment },
    });
  },

  async confirmPayment(req, res) {
    const payment = await orderService.confirmPayment({
      orderId: Number(req.params.id),
      paymentId: Number(req.params.paymentId),
      actor: req.user,
    });
    return sendSuccess(res, {
      message: 'Payment receipt confirmed.',
      data: { payment },
    });
  },

  async addReview(req, res) {
    const review = await orderService.addReview({
      orderId: Number(req.params.id),
      buyerId: req.user.id,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    return sendSuccess(res, {
      status: 201,
      message: 'Review submitted.',
      data: { review },
    });
  },

  async farmerEarnings(req, res) {
    const earnings = await orderService.getFarmerEarnings(req.user.id);
    return sendSuccess(res, { data: { earnings } });
  },

  async listNegotiation(req, res) {
    const messages = await orderService.listNegotiationMessages(
      Number(req.params.enquiryId),
      req.user
    );
    return sendSuccess(res, { data: { messages } });
  },

  async postNegotiation(req, res) {
    const msg = await orderService.postNegotiationMessage({
      enquiryId: Number(req.params.enquiryId),
      sender: req.user,
      proposedPrice: req.body.proposedPrice,
      proposedQuantity: req.body.proposedQuantity,
      message: req.body.message,
    });
    return sendSuccess(res, {
      status: 201,
      message: 'Negotiation message sent.',
      data: { message: msg },
    });
  },

  async createComplaint(req, res) {
    const complaint = await orderService.createComplaint({
      reporterId: req.user.id,
      ...req.body,
    });
    return sendSuccess(res, {
      status: 201,
      message: 'Complaint submitted for admin review.',
      data: { complaint },
    });
  },

  async listComplaints(req, res) {
    const complaints = await orderService.listComplaints(req.user);
    return sendSuccess(res, { data: { complaints } });
  },

  async resolveComplaint(req, res) {
    const complaint = await orderService.resolveComplaint({
      complaintId: Number(req.params.id),
      adminId: req.user.id,
      status: req.body.status,
      resolutionNotes: req.body.resolutionNotes,
    });
    return sendSuccess(res, {
      message: `Complaint marked as ${complaint.status}.`,
      data: { complaint },
    });
  },
};
