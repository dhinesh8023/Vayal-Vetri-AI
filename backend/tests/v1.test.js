import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/index.js';
import { getJwtSecret } from '../src/middleware/auth.js';
import { verifyFileSignature } from '../src/middleware/upload.js';
import { farmService } from '../src/services/farmService.js';
import { notificationService } from '../src/services/notificationService.js';
import { marketplaceModel } from '../src/models/marketplaceModel.js';
import { createVayalVetriClient } from '../../shared/api/createVayalVetriClient.js';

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

test('GET / and /api/v1/docs return standardized API catalog and rate limit headers', async () => {
  const rootRes = await fetch(`${baseUrl}/`);
  assert.equal(rootRes.status, 200);
  const rootJson = await rootRes.json();
  assert.equal(rootJson.version, '2.0.0');
  assert.ok(rootJson.apiVersions.includes('v1'));

  const docsRes = await fetch(`${baseUrl}/api/v1/docs`);
  assert.equal(docsRes.status, 200);
  assert.ok(docsRes.headers.get('x-ratelimit-limit'));
  assert.ok(docsRes.headers.get('x-ratelimit-remaining'));
  assert.ok(docsRes.headers.get('x-ratelimit-reset'));

  const docsJson = await docsRes.json();
  assert.equal(docsJson.success, true);
  assert.equal(docsJson.data.version, 'v1');
  assert.ok(docsJson.data.endpoints.includes('GET|POST /api/v1/farms'));
});

test('CORS allows web, Expo localhost, and blocks untrusted origins with 403 CORS_FORBIDDEN', async () => {
  const blocked = await fetch(`${baseUrl}/api/v1/docs`, {
    headers: { Origin: 'https://evil-untrusted-site.example.com' },
  });
  assert.equal(blocked.status, 403);
  const blockedJson = await blocked.json();
  assert.equal(blockedJson.success, false);
  assert.equal(blockedJson.error.code, 'CORS_FORBIDDEN');

  const mobileExpo = await fetch(`${baseUrl}/api/v1/docs`, {
    headers: { Origin: 'http://localhost:8081', 'X-Client-Platform': 'mobile-android' },
  });
  assert.equal(mobileExpo.status, 200);
  assert.equal(mobileExpo.headers.get('access-control-allow-origin'), 'http://localhost:8081');
});

test('/api/v1 centralized 404 & NetReturn envelope work properly', async () => {
  const notFoundV1 = await fetch(`${baseUrl}/api/v1/does-not-exist`);
  assert.equal(notFoundV1.status, 404);
  const nfJson = await notFoundV1.json();
  assert.equal(nfJson.success, false);
  assert.equal(nfJson.error.code, 'NOT_FOUND');

  const nrRes = await fetch(`${baseUrl}/api/v1/net-return/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      quantityKg: 500,
      markets: [
        { marketName: 'Market A', sellingPricePerKg: 20, transportExpense: 200 },
        { marketName: 'Market B', sellingPricePerKg: 25, transportExpense: 1000 },
      ],
    }),
  });
  assert.equal(nrRes.status, 200);
  const nrJson = await nrRes.json();
  assert.equal(nrJson.success, true);
  assert.equal(nrJson.data.recommended.marketName, 'Market B');
});

test('/api/v1 input validation returns 400 VALIDATION_ERROR details', async () => {
  const farmerToken = makeToken('farmer', 10);

  const badFarm = await fetch(`${baseUrl}/api/v1/farms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${farmerToken}`,
    },
    body: JSON.stringify({ farmName: 'Plot A', areaAcres: -2, village: 'X', district: 'Y' }),
  });
  assert.equal(badFarm.status, 400);
  const farmJson = await badFarm.json();
  assert.equal(farmJson.success, false);
  assert.equal(farmJson.error.code, 'VALIDATION_ERROR');
  assert.ok(Array.isArray(farmJson.error.details));

  const badId = await fetch(`${baseUrl}/api/v1/farms/not-an-id`, {
    headers: { Authorization: `Bearer ${farmerToken}` },
  });
  assert.equal(badId.status, 400);
  const badIdJson = await badId.json();
  assert.equal(badIdJson.error.code, 'VALIDATION_ERROR');

  const badRefresh = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(badRefresh.status, 400);
});

test('/api/v1 enforces authentication and RBAC across farms, profiles, crops, notifications, uploads', async () => {
  const noAuth = await fetch(`${baseUrl}/api/v1/farms`);
  assert.equal(noAuth.status, 401);

  const noAuthProfile = await fetch(`${baseUrl}/api/v1/profiles/me`);
  assert.equal(noAuthProfile.status, 401);

  const noAuthNotif = await fetch(`${baseUrl}/api/v1/notifications`);
  assert.equal(noAuthNotif.status, 401);

  const buyerToken = makeToken('buyer', 2);
  const buyerToFarms = await fetch(`${baseUrl}/api/v1/farms`, {
    headers: { Authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(buyerToFarms.status, 403);

  const buyerToFarmerProfile = await fetch(`${baseUrl}/api/v1/profiles/farmer`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${buyerToken}`,
    },
    body: JSON.stringify({ village: 'Thanjavur' }),
  });
  assert.equal(buyerToFarmerProfile.status, 403);

  const farmerToken = makeToken('farmer', 1);
  const farmerCreateCrop = await fetch(`${baseUrl}/api/v1/crops`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${farmerToken}`,
    },
    body: JSON.stringify({ nameEn: 'Millet', nameTa: 'தினை' }),
  });
  assert.equal(farmerCreateCrop.status, 403);

  const farmerSendNotif = await fetch(`${baseUrl}/api/v1/notifications`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${farmerToken}`,
    },
    body: JSON.stringify({ title: 'Hi', message: 'Test' }),
  });
  assert.equal(farmerSendNotif.status, 403);
});

test('Upload security validates magic bytes and rejects disallowed file MIME types', async () => {
  // Valid PNG header vs fake text payload spoofed as JPEG
  const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const fakeJpg = Buffer.from('#!/bin/sh\nrm -rf /', 'utf8');
  assert.equal(verifyFileSignature(pngBuf, 'image/png'), true);
  assert.equal(verifyFileSignature(fakeJpg, 'image/jpeg'), false);

  const farmerToken = makeToken('farmer', 1);
  const form = new FormData();
  form.append('entityType', 'listing');
  form.append('file', new Blob(['hello world'], { type: 'text/plain' }), 'malicious.txt');

  const res = await fetch(`${baseUrl}/api/v1/uploads`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${farmerToken}` },
    body: form,
  });
  assert.equal(res.status, 400);
  const json = await res.json();
  assert.equal(json.success, false);
  assert.equal(json.error.code, 'INVALID_FILE_TYPE');
});

test('Farm & Notification services verify ownership checks with mock DB', async () => {
  const mockDb = {
    async query(sql) {
      if (sql.includes('FROM farms WHERE id = $1')) {
        return { rows: [] };
      }
      if (sql.includes('UPDATE notifications SET is_read = TRUE WHERE id = $1')) {
        return { rows: [] };
      }
      return { rows: [] };
    },
  };

  await assert.rejects(
    () => farmService.getFarm(999, 1, mockDb),
    (err) => err.statusCode === 404 && err.code === 'FARM_NOT_FOUND'
  );

  await assert.rejects(
    () => notificationService.markRead(888, 1, mockDb),
    (err) => err.statusCode === 404 && err.code === 'NOTIFICATION_NOT_FOUND'
  );

  // Ensure count query bind parameter count matches placeholders when no filters passed
  let recordedCalls = [];
  const listingMockDb = {
    async query(sql, params) {
      recordedCalls.push({ sql, params });
      if (sql.includes('COUNT(*)')) return { rows: [{ total: 0 }] };
      return { rows: [] };
    },
  };
  await marketplaceModel.listOpenListings({ viewerId: 0, isAdmin: false }, listingMockDb);
  assert.equal(recordedCalls[0].params.length, 0);
  assert.equal(recordedCalls[1].params.length, 4);
});

test('Shared Web/Mobile API SDK communicates with /api/v1/net-return and /api/v1/docs', async () => {
  const sdk = createVayalVetriClient({
    baseUrl,
    clientPlatform: 'mobile-ios',
    getAccessToken: () => null,
  });

  const nr = await sdk.intelligence.calculateNetReturn({
    quantityKg: 500,
    markets: [
      { marketName: 'Local', sellingPricePerKg: 20, transportExpense: 200 },
      { marketName: 'Hub', sellingPricePerKg: 25, transportExpense: 1000 },
    ],
  });
  assert.equal(nr.success, true);
  assert.equal(nr.data.recommended.marketName, 'Hub');
});
