import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/index.js';
import { getJwtSecret } from '../src/middleware/auth.js';
import { isValidOrderTransition, orderService } from '../src/services/orderService.js';

let server;
let baseUrl;

function makeToken(role, id = 1) {
  return jwt.sign({ id, role, preferred_language: 'en' }, getJwtSecret(), { expiresIn: '1h' });
}

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('Order lifecycle transition matrix validates valid and invalid paths', () => {
  assert.equal(isValidOrderTransition('pending', 'accepted'), true);
  assert.equal(isValidOrderTransition('accepted', 'processing'), true);
  assert.equal(isValidOrderTransition('processing', 'ready_for_delivery'), true);
  assert.equal(isValidOrderTransition('ready_for_delivery', 'delivered'), true);
  assert.equal(isValidOrderTransition('delivered', 'completed'), true);
  assert.equal(isValidOrderTransition('pending', 'cancelled'), true);
  assert.equal(isValidOrderTransition('accepted', 'disputed'), true);

  assert.equal(isValidOrderTransition('pending', 'completed'), false);
  assert.equal(isValidOrderTransition('completed', 'cancelled'), false);
  assert.equal(isValidOrderTransition('cancelled', 'accepted'), false);
});

test('End-to-end mock DB flow: buyer orders → farmer accepts → processing → ready → delivered → completed → review', async () => {
  let orderRow = null;
  const mockDb = {
    async query(sql, params) {
      if (sql.includes('FROM produce_listings')) {
        return {
          rows: [
            {
              id: 10,
              farmer_id: 1,
              quantity: 500,
              unit: 'kg',
              expected_price: 25,
              status: 'open',
              moderation_status: 'active',
            },
          ],
        };
      }
      if (sql.includes('INSERT INTO orders')) {
        orderRow = {
          id: 99,
          order_code: params[0],
          listing_id: params[1],
          farmer_id: params[3],
          buyer_id: params[4],
          quantity: params[5],
          unit: params[6],
          unit_price: params[7],
          total_amount: params[8],
          payment_method: params[9],
          status: 'pending',
        };
        return { rows: [orderRow] };
      }
      if (sql.includes('SELECT * FROM orders WHERE id = $1')) {
        return { rows: orderRow ? [orderRow] : [] };
      }
      if (sql.includes('UPDATE orders') && sql.includes('SET status = $1')) {
        orderRow = { ...orderRow, status: params[0] };
        return { rows: [orderRow] };
      }
      if (sql.includes('INSERT INTO marketplace_reviews')) {
        return {
          rows: [{ id: 1, order_id: params[0], rating: params[4], comment: params[5] }],
        };
      }
      return { rows: [] };
    },
  };

  const farmer = { id: 1, role: 'farmer' };
  const buyer = { id: 2, role: 'buyer' };

  const created = await orderService.createOrder(
    { buyerId: 2, listingId: 10, quantity: 200, paymentMethod: 'upi_direct' },
    mockDb
  );
  assert.equal(created.status, 'pending');
  assert.equal(created.total_amount, 5000);

  const accepted = await orderService.transitionStatus(
    { orderId: 99, nextStatus: 'accepted', actor: farmer, note: 'Confirmed stock' },
    mockDb
  );
  assert.equal(accepted.status, 'accepted');

  await orderService.transitionStatus({ orderId: 99, nextStatus: 'processing', actor: farmer }, mockDb);
  await orderService.transitionStatus({ orderId: 99, nextStatus: 'ready_for_delivery', actor: farmer }, mockDb);
  await orderService.transitionStatus({ orderId: 99, nextStatus: 'delivered', actor: buyer }, mockDb);
  const completed = await orderService.transitionStatus(
    { orderId: 99, nextStatus: 'completed', actor: buyer },
    mockDb
  );
  assert.equal(completed.status, 'completed');

  const review = await orderService.addReview(
    { orderId: 99, buyerId: 2, rating: 5, comment: 'Fresh tomatoes, fair price!' },
    mockDb
  );
  assert.equal(review.rating, 5);
});

test('/api/v1/orders enforces authentication, RBAC, and validation', async () => {
  const unauth = await fetch(`${baseUrl}/api/v1/orders`);
  assert.equal(unauth.status, 401);

  const farmerToken = makeToken('farmer', 1);
  const farmerOrder = await fetch(`${baseUrl}/api/v1/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${farmerToken}` },
    body: JSON.stringify({ listingId: 1, quantity: 100 }),
  });
  assert.equal(farmerOrder.status, 403);

  const buyerToken = makeToken('buyer', 2);
  const buyerResolveComplaint = await fetch(`${baseUrl}/api/v1/orders/complaints/1/resolve`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({ status: 'resolved' }),
  });
  assert.equal(buyerResolveComplaint.status, 403);

  const badRating = await fetch(`${baseUrl}/api/v1/orders/1/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({ rating: 9 }),
  });
  assert.equal(badRating.status, 400);
});
