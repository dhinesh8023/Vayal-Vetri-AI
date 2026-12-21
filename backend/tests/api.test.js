import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import authRouter from '../src/routes/auth.js';
import farmerRouter from '../src/routes/farmer.js';
import mandiRouter from '../src/routes/mandi.js';
import netReturnRouter from '../src/routes/netReturn.js';
import assistantRouter from '../src/routes/assistant.js';
import marketplaceRouter from '../src/routes/marketplace.js';
import adminRouter from '../src/routes/admin.js';
import { getJwtSecret } from '../src/middleware/auth.js';
import { securityHeaders } from '../src/middleware/rateLimit.js';

const app = express();
app.use(securityHeaders);
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/farmer', farmerRouter);
app.use('/api/mandi', mandiRouter);
app.use('/api/net-return', netReturnRouter);
app.use('/api/assistant', assistantRouter);
app.use('/api/marketplace', marketplaceRouter);
app.use('/api/admin', adminRouter);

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

test('POST /api/auth/register rejects public admin registration with 403', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'admin', mobileNumber: '9999999999', password: 'password123' }),
  });
  assert.equal(res.status, 403);
});

test('POST /api/auth/register validates invalid mobile and missing farmer fields', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'farmer', mobileNumber: '123', password: 'password123' }),
  });
  assert.equal(res.status, 400);
});

test('POST /api/auth/login rejects missing credentials with 400', async () => {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: '' }),
  });
  assert.equal(res.status, 400);
});

test('Role-based authorization blocks unauthenticated and cross-role access', async () => {
  const noAuthFarmer = await fetch(`${baseUrl}/api/farmer/dashboard`);
  assert.equal(noAuthFarmer.status, 401);

  const buyerToken = makeToken('buyer', 2);
  const buyerToFarmer = await fetch(`${baseUrl}/api/farmer/dashboard`, {
    headers: { Authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(buyerToFarmer.status, 403);

  const farmerToken = makeToken('farmer', 1);
  const farmerToAdmin = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${farmerToken}` },
  });
  assert.equal(farmerToAdmin.status, 403);

  const buyerCreateListing = await fetch(`${baseUrl}/api/marketplace/listings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${buyerToken}` },
    body: JSON.stringify({ cropId: 1, quantity: 500, expectedPrice: 25, village: 'A', district: 'B' }),
  });
  assert.equal(buyerCreateListing.status, 403);
});

test('POST /api/net-return/calculate returns ranked markets and rejects invalid payload', async () => {
  const okRes = await fetch(`${baseUrl}/api/net-return/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      quantityKg: 500,
      markets: [
        { marketName: 'Market A', sellingPricePerKg: 20, transportExpense: 200 },
        { marketName: 'Market B', sellingPricePerKg: 25, transportExpense: 1000 },
        { marketName: 'Market C', sellingPricePerKg: 23, transportExpense: 300 },
      ],
    }),
  });
  assert.equal(okRes.status, 200);
  const body = await okRes.json();
  assert.equal(body.recommended.marketName, 'Market B');
  assert.equal(body.recommended.estimatedNetReturn, 11500);

  const badRes = await fetch(`${baseUrl}/api/net-return/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantityKg: -5, markets: [] }),
  });
  assert.equal(badRes.status, 400);
});

test('POST /api/assistant/ask validates input and detects Tamil vs English', async () => {
  const emptyRes = await fetch(`${baseUrl}/api/assistant/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: '' }),
  });
  assert.equal(emptyRes.status, 400);

  const taRes = await fetch(`${baseUrl}/api/assistant/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'வணக்கம், உதவுங்கள்' }),
  });
  assert.equal(taRes.status, 200);
  const taBody = await taRes.json();
  assert.equal(taBody.language, 'ta');

  const enRes = await fetch(`${baseUrl}/api/assistant/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Hello, can you help me?' }),
  });
  assert.equal(enRes.status, 200);
  const enBody = await enRes.json();
  assert.equal(enBody.language, 'en');
});

test('Security headers and AGMARKNET unconfigured check work as expected', async () => {
  const adminToken = makeToken('admin', 9);
  const syncRes = await fetch(`${baseUrl}/api/admin/market-prices/sync-agmarknet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ state: 'Tamil Nadu' }),
  });
  assert.equal(syncRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(syncRes.headers.get('x-frame-options'), 'DENY');
  assert.equal(syncRes.status, 503);
});
