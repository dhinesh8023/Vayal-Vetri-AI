import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/index.js';
import {
  computeProfitLossSummary,
  hasSyncConflict,
} from '../src/services/farmerServicesService.js';

function request(server, method, path, body) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(data);
          } catch {
            json = data;
          }
          resolve({ status: res.statusCode, body: json });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('computeProfitLossSummary calculates income, expenses, margin, and crop breakdown', () => {
  const expenses = [
    { category: 'seeds', crop_name: 'Tomato', amount: 1500 },
    { category: 'transport', crop_name: 'Tomato', amount: 800 },
    { category: 'labor', crop_name: 'Onion', amount: 1200 },
  ];
  const incomes = [
    { source_type: 'harvest_sale', crop_name: 'Tomato', amount: 12000 },
    { source_type: 'marketplace_order', crop_name: 'Onion', amount: 3000 },
  ];
  const summary = computeProfitLossSummary(expenses, incomes);
  assert.equal(summary.totalIncome, 15000);
  assert.equal(summary.totalExpenses, 3500);
  assert.equal(summary.netProfit, 11500);
  assert.equal(summary.status, 'profit');
  assert.equal(summary.byCategory.seeds, 1500);
  assert.equal(summary.byCrop.length, 2);
});

test('hasSyncConflict detects stale offline updates safely', () => {
  assert.equal(hasSyncConflict('2026-12-28T10:00:00Z', '2026-12-28T09:55:00Z'), true);
  assert.equal(hasSyncConflict('2026-12-28T09:55:00Z', '2026-12-28T10:00:00Z'), false);
  assert.equal(hasSyncConflict(null, '2026-12-28T10:00:00Z'), false);
});

test('/api/v1/farmer-services enforces auth and RBAC across protected routes', async () => {
  const server = app.listen(0);
  try {
    const exp = await request(server, 'GET', '/api/v1/farmer-services/expenses');
    assert.equal(exp.status, 401);

    const pnl = await request(server, 'GET', '/api/v1/farmer-services/reports/profit-loss');
    assert.equal(pnl.status, 401);

    const sync = await request(server, 'POST', '/api/v1/farmer-services/sync', { expenses: [] });
    assert.equal(sync.status, 401);

    const prefs = await request(server, 'GET', '/api/v1/farmer-services/notification-preferences');
    assert.equal(prefs.status, 401);

    const admin = await request(server, 'GET', '/api/v1/farmer-services/admin/analytics');
    assert.equal(admin.status, 401);
  } finally {
    server.close();
  }
});
