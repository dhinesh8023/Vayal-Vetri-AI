import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/index.js';
import { estimateTransportExpense } from '../src/services/netReturnService.js';

let server;
let baseUrl;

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

test('estimateTransportExpense calculates freight cost and rejects invalid inputs', () => {
  const est = estimateTransportExpense({
    distanceKm: 45,
    quantityKg: 500,
    vehicleType: 'mini_truck',
  });
  assert.equal(est.isEstimate, true);
  assert.equal(est.estimatedTrips, 1);
  assert.equal(est.estimatedTransportExpense, 990);

  assert.throws(
    () => estimateTransportExpense({ distanceKm: -5, quantityKg: 500 }),
    /Distance in km must be zero or positive/
  );
});

test('POST /api/v1/market-intelligence/transport-estimate returns 200 and validates', async () => {
  const res = await fetch(`${baseUrl}/api/v1/market-intelligence/transport-estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ distanceKm: 30, quantityKg: 500, vehicleType: 'mini_truck' }),
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.success, true);
  assert.equal(json.data.estimatedTransportExpense, 720);

  const badRes = await fetch(`${baseUrl}/api/v1/market-intelligence/transport-estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ distanceKm: -1, quantityKg: 0 }),
  });
  assert.equal(badRes.status, 400);
});

test('/api/v1/market-intelligence/insights and /alerts/evaluate require farmer/admin auth', async () => {
  const insRes = await fetch(`${baseUrl}/api/v1/market-intelligence/insights`);
  assert.equal(insRes.status, 401);

  const alertRes = await fetch(`${baseUrl}/api/v1/market-intelligence/alerts/evaluate`, {
    method: 'POST',
  });
  assert.equal(alertRes.status, 401);
});
