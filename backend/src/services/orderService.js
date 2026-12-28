import crypto from 'node:crypto';
import { pool } from '../config/db.js';
import { notificationService } from './notificationService.js';
import { AppError } from '../utils/apiResponse.js';

export const ALLOWED_ORDER_TRANSITIONS = {
  pending: ['accepted', 'cancelled'],
  accepted: ['processing', 'cancelled', 'disputed'],
  processing: ['ready_for_delivery', 'cancelled', 'disputed'],
  ready_for_delivery: ['delivered', 'disputed'],
  delivered: ['completed', 'disputed'],
  completed: [],
  cancelled: [],
  disputed: ['completed', 'cancelled'],
};

const FARMER_ALLOWED_TARGETS = new Set(['accepted', 'processing', 'ready_for_delivery', 'cancelled', 'disputed']);
const BUYER_ALLOWED_TARGETS = new Set(['delivered', 'completed', 'cancelled', 'disputed']);

export function isValidOrderTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_ORDER_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

function generateOrderCode() {
  return `VV-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

export const orderService = {
  async createOrder({ buyerId, listingId, enquiryId = null, quantity, unitPrice, paymentMethod = 'upi_direct', deliveryAddress = null, deliveryNotes = null }, db = pool) {
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new AppError('Order quantity must be a positive number.', 400, 'VALIDATION_ERROR');
    }

    const listingRes = await db.query(
      `SELECT id, farmer_id, quantity, unit, expected_price, status, moderation_status
       FROM produce_listings
       WHERE id = $1`,
      [listingId]
    );
    const listing = listingRes.rows[0];
    if (!listing || listing.moderation_status === 'removed') {
      throw new AppError('Produce listing not found.', 404, 'LISTING_NOT_FOUND');
    }
    if (listing.status !== 'open') {
      throw new AppError('This listing is no longer open for orders.', 400, 'LISTING_UNAVAILABLE');
    }
    if (listing.farmer_id === buyerId) {
      throw new AppError('You cannot place an order on your own listing.', 400, 'SELF_ORDER_NOT_ALLOWED');
    }
    if (qty > Number(listing.quantity)) {
      throw new AppError(
        `Requested quantity (${qty}) exceeds available quantity (${listing.quantity}).`,
        400,
        'INSUFFICIENT_QUANTITY'
      );
    }

    const finalUnitPrice = unitPrice ? Number(unitPrice) : Number(listing.expected_price);
    if (!Number.isFinite(finalUnitPrice) || finalUnitPrice <= 0) {
      throw new AppError('Unit price must be a positive number.', 400, 'VALIDATION_ERROR');
    }

    const totalAmount = Number((qty * finalUnitPrice).toFixed(2));
    const orderCode = generateOrderCode();

    const insertRes = await db.query(
      `INSERT INTO orders
        (order_code, listing_id, enquiry_id, farmer_id, buyer_id, quantity, unit, unit_price, total_amount, payment_method, payment_status, delivery_address, delivery_notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending', $11, $12, 'pending')
       RETURNING *`,
      [
        orderCode,
        listing.id,
        enquiryId ? Number(enquiryId) : null,
        listing.farmer_id,
        buyerId,
        qty,
        listing.unit,
        finalUnitPrice,
        totalAmount,
        paymentMethod,
        deliveryAddress,
        deliveryNotes,
      ]
    );
    const order = insertRes.rows[0];

    await db.query(
      `INSERT INTO order_status_history (order_id, previous_status, new_status, changed_by, note)
       VALUES ($1, NULL, 'pending', $2, 'Order placed by buyer')`,
      [order.id, buyerId]
    );

    notificationService
      .send(
        listing.farmer_id,
        {
          title: `New Order ${order.order_code}`,
          message: `Buyer placed an order for ${qty} ${listing.unit} (₹${totalAmount.toLocaleString()}).`,
          type: 'marketplace',
          metadata: { orderId: order.id, orderCode: order.order_code },
        },
        db
      )
      .catch(() => {});

    return order;
  },

  async listOrdersForUser(user, { status } = {}, db = pool) {
    const conditions = [];
    const params = [];

    if (user.role === 'farmer') {
      params.push(user.id);
      conditions.push(`o.farmer_id = $${params.length}`);
    } else if (user.role === 'buyer') {
      params.push(user.id);
      conditions.push(`o.buyer_id = $${params.length}`);
    }

    if (status) {
      params.push(status);
      conditions.push(`o.status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await db.query(
      `SELECT o.*, c.name_en, c.name_ta,
              fp.full_name AS farmer_name,
              bp.business_name AS buyer_business_name,
              bp.contact_person AS buyer_contact_person
       FROM orders o
       JOIN produce_listings pl ON pl.id = o.listing_id
       JOIN crops c ON c.id = pl.crop_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = o.farmer_id
       LEFT JOIN buyer_profiles bp ON bp.user_id = o.buyer_id
       ${whereClause}
       ORDER BY o.created_at DESC
       LIMIT 100`,
      params
    );
    return res.rows;
  },

  async getOrderDetail(orderId, user, db = pool) {
    const res = await db.query(
      `SELECT o.*, c.name_en, c.name_ta, pl.district, pl.village,
              fp.full_name AS farmer_name,
              bp.business_name AS buyer_business_name,
              bp.contact_person AS buyer_contact_person
       FROM orders o
       JOIN produce_listings pl ON pl.id = o.listing_id
       JOIN crops c ON c.id = pl.crop_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = o.farmer_id
       LEFT JOIN buyer_profiles bp ON bp.user_id = o.buyer_id
       WHERE o.id = $1`,
      [orderId]
    );
    const order = res.rows[0];
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    if (user.role !== 'admin' && order.farmer_id !== user.id && order.buyer_id !== user.id) {
      throw new AppError('Access denied for this order.', 403, 'FORBIDDEN');
    }

    const [historyRes, paymentsRes, reviewRes] = await Promise.all([
      db.query(
        `SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC`,
        [orderId]
      ),
      db.query(
        `SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC`,
        [orderId]
      ),
      db.query(`SELECT * FROM marketplace_reviews WHERE order_id = $1`, [orderId]),
    ]);

    return {
      ...order,
      statusHistory: historyRes.rows,
      payments: paymentsRes.rows,
      review: reviewRes.rows[0] || null,
    };
  },

  async transitionStatus({ orderId, nextStatus, actor, note = '', reason = '' }, db = pool) {
    const res = await db.query(`SELECT * FROM orders WHERE id = $1`, [orderId]);
    const order = res.rows[0];
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    if (actor.role !== 'admin') {
      const isFarmer = order.farmer_id === actor.id;
      const isBuyer = order.buyer_id === actor.id;
      if (!isFarmer && !isBuyer) {
        throw new AppError('Access denied for this order.', 403, 'FORBIDDEN');
      }
      if (isFarmer && !FARMER_ALLOWED_TARGETS.has(nextStatus)) {
        throw new AppError(`Farmer cannot set order status to '${nextStatus}'.`, 403, 'FORBIDDEN_TRANSITION');
      }
      if (isBuyer && !BUYER_ALLOWED_TARGETS.has(nextStatus)) {
        throw new AppError(`Buyer cannot set order status to '${nextStatus}'.`, 403, 'FORBIDDEN_TRANSITION');
      }
    }

    if (!isValidOrderTransition(order.status, nextStatus)) {
      throw new AppError(
        `Invalid order status transition from '${order.status}' to '${nextStatus}'.`,
        400,
        'INVALID_STATUS_TRANSITION'
      );
    }

    const updatedRes = await db.query(
      `UPDATE orders
       SET status = $1,
           cancellation_reason = CASE WHEN $1 = 'cancelled' THEN COALESCE($2, cancellation_reason) ELSE cancellation_reason END,
           dispute_reason = CASE WHEN $1 = 'disputed' THEN COALESCE($2, dispute_reason) ELSE dispute_reason END,
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [nextStatus, reason || note || null, orderId]
    );
    const updated = updatedRes.rows[0];

    await db.query(
      `INSERT INTO order_status_history (order_id, previous_status, new_status, changed_by, note)
       VALUES ($1, $2, $3, $4, $5)`,
      [orderId, order.status, nextStatus, actor.id, note || reason || `Updated to ${nextStatus}`]
    );

    const notifyTarget = actor.id === order.farmer_id ? order.buyer_id : order.farmer_id;
    notificationService
      .send(
        notifyTarget,
        {
          title: `Order ${order.order_code} → ${nextStatus.replace(/_/g, ' ')}`,
          message: note || reason || `Order status updated from ${order.status} to ${nextStatus}.`,
          type: 'marketplace',
          metadata: { orderId, status: nextStatus },
        },
        db
      )
      .catch(() => {});

    return updated;
  },

  async recordPayment({ orderId, payer, method, referenceId = null, notes = null }, db = pool) {
    const orderRes = await db.query(`SELECT * FROM orders WHERE id = $1`, [orderId]);
    const order = orderRes.rows[0];
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    if (payer.role !== 'admin' && order.buyer_id !== payer.id) {
      throw new AppError('Only the buyer or admin can submit payment confirmation.', 403, 'FORBIDDEN');
    }

    const status = method === 'cash_on_delivery' ? 'pending' : 'awaiting_confirmation';
    const insertRes = await db.query(
      `INSERT INTO payments (order_id, payer_id, payee_id, amount, method, reference_id, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [order.id, order.buyer_id, order.farmer_id, order.total_amount, method, referenceId, status, notes]
    );

    await db.query(
      `UPDATE orders SET payment_method = $1, payment_status = $2, updated_at = NOW() WHERE id = $3`,
      [method, status, order.id]
    );

    notificationService
      .send(
        order.farmer_id,
        {
          title: `Payment Recorded (${order.order_code})`,
          message: `Buyer recorded ₹${Number(order.total_amount).toLocaleString()} via ${method.replace(/_/g, ' ')}.`,
          type: 'marketplace',
          metadata: { orderId: order.id, referenceId },
        },
        db
      )
      .catch(() => {});

    return insertRes.rows[0];
  },

  async confirmPayment({ orderId, paymentId, actor }, db = pool) {
    const orderRes = await db.query(`SELECT * FROM orders WHERE id = $1`, [orderId]);
    const order = orderRes.rows[0];
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    if (actor.role !== 'admin' && order.farmer_id !== actor.id) {
      throw new AppError('Only the farmer or admin can confirm payment receipt.', 403, 'FORBIDDEN');
    }

    const payRes = await db.query(
      `UPDATE payments
       SET status = 'paid', confirmed_by = $1, confirmed_at = NOW()
       WHERE id = $2 AND order_id = $3
       RETURNING *`,
      [actor.id, paymentId, orderId]
    );
    if (payRes.rows.length === 0) {
      throw new AppError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');
    }

    await db.query(
      `UPDATE orders SET payment_status = 'paid', updated_at = NOW() WHERE id = $1`,
      [orderId]
    );
    return payRes.rows[0];
  },

  async addReview({ orderId, buyerId, rating, comment = '' }, db = pool) {
    const orderRes = await db.query(`SELECT * FROM orders WHERE id = $1`, [orderId]);
    const order = orderRes.rows[0];
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    if (order.buyer_id !== buyerId) {
      throw new AppError('Only the buyer of this order can leave a review.', 403, 'FORBIDDEN');
    }
    if (order.status !== 'completed') {
      throw new AppError('Reviews can only be submitted for completed orders.', 400, 'ORDER_NOT_COMPLETED');
    }

    const res = await db.query(
      `INSERT INTO marketplace_reviews (order_id, listing_id, farmer_id, buyer_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [order.id, order.listing_id, order.farmer_id, buyerId, Number(rating), comment]
    );
    return res.rows[0];
  },

  async getFarmerEarnings(farmerId, db = pool) {
    const res = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_orders,
         COUNT(*) FILTER (WHERE status IN ('pending', 'accepted', 'processing', 'ready_for_delivery', 'delivered'))::int AS active_orders,
         COALESCE(SUM(total_amount) FILTER (WHERE status = 'completed'), 0)::numeric(12,2) AS total_completed_earnings,
         COALESCE(SUM(total_amount) FILTER (WHERE status IN ('accepted', 'processing', 'ready_for_delivery', 'delivered')), 0)::numeric(12,2) AS pending_earnings,
         COALESCE((SELECT ROUND(AVG(rating), 2) FROM marketplace_reviews WHERE farmer_id = $1), 0)::numeric(4,2) AS avg_rating,
         COALESCE((SELECT COUNT(*)::int FROM marketplace_reviews WHERE farmer_id = $1), 0) AS review_count
       FROM orders
       WHERE farmer_id = $1`,
      [farmerId]
    );
    return res.rows[0];
  },

  async listNegotiationMessages(enquiryId, user, db = pool) {
    const enqRes = await db.query(
      `SELECT be.buyer_id, pl.farmer_id
       FROM buyer_enquiries be
       JOIN produce_listings pl ON pl.id = be.listing_id
       WHERE be.id = $1`,
      [enquiryId]
    );
    const enq = enqRes.rows[0];
    if (!enq) throw new AppError('Enquiry not found.', 404, 'ENQUIRY_NOT_FOUND');
    if (user.role !== 'admin' && enq.buyer_id !== user.id && enq.farmer_id !== user.id) {
      throw new AppError('Access denied for this negotiation thread.', 403, 'FORBIDDEN');
    }

    const res = await db.query(
      `SELECT nm.*, u.role AS sender_role
       FROM negotiation_messages nm
       JOIN users u ON u.id = nm.sender_id
       WHERE nm.enquiry_id = $1
       ORDER BY nm.created_at ASC`,
      [enquiryId]
    );
    return res.rows;
  },

  async postNegotiationMessage({ enquiryId, sender, proposedPrice = null, proposedQuantity = null, message }, db = pool) {
    const enqRes = await db.query(
      `SELECT be.id, be.buyer_id, pl.farmer_id
       FROM buyer_enquiries be
       JOIN produce_listings pl ON pl.id = be.listing_id
       WHERE be.id = $1`,
      [enquiryId]
    );
    const enq = enqRes.rows[0];
    if (!enq) throw new AppError('Enquiry not found.', 404, 'ENQUIRY_NOT_FOUND');
    if (sender.role !== 'admin' && enq.buyer_id !== sender.id && enq.farmer_id !== sender.id) {
      throw new AppError('Access denied for this negotiation thread.', 403, 'FORBIDDEN');
    }

    const insertRes = await db.query(
      `INSERT INTO negotiation_messages (enquiry_id, sender_id, proposed_price, proposed_quantity, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        enquiryId,
        sender.id,
        proposedPrice ? Number(proposedPrice) : null,
        proposedQuantity ? Number(proposedQuantity) : null,
        String(message).trim(),
      ]
    );
    return insertRes.rows[0];
  },

  async createComplaint({ reporterId, orderId = null, listingId = null, category = 'quality', description }, db = pool) {
    const res = await db.query(
      `INSERT INTO complaints (reporter_id, order_id, listing_id, category, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [reporterId, orderId ? Number(orderId) : null, listingId ? Number(listingId) : null, category, String(description).trim()]
    );
    return res.rows[0];
  },

  async listComplaints(user, db = pool) {
    if (user.role === 'admin') {
      const res = await db.query(
        `SELECT cp.*, u.role AS reporter_role
         FROM complaints cp
         JOIN users u ON u.id = cp.reporter_id
         ORDER BY cp.created_at DESC
         LIMIT 100`
      );
      return res.rows;
    }
    const res = await db.query(
      `SELECT * FROM complaints WHERE reporter_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [user.id]
    );
    return res.rows;
  },

  async resolveComplaint({ complaintId, adminId, status, resolutionNotes = '' }, db = pool) {
    const res = await db.query(
      `UPDATE complaints
       SET status = $1, resolution_notes = $2, resolved_by = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, resolutionNotes, adminId, complaintId]
    );
    if (res.rows.length === 0) {
      throw new AppError('Complaint not found.', 404, 'COMPLAINT_NOT_FOUND');
    }
    return res.rows[0];
  },
};
