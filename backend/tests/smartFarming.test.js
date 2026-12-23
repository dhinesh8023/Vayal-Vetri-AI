import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/index.js';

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

test('/api/v1/smart-farming/disease-reports and /soil-reports require authentication', async () => {
  const dRes = await fetch(`${baseUrl}/api/v1/smart-farming/disease-reports`);
  assert.equal(dRes.status, 401);

  const sRes = await fetch(`${baseUrl}/api/v1/smart-farming/soil-reports`);
  assert.equal(sRes.status, 401);
});

test('/api/v1/smart-farming validation rejects missing symptoms, bad pH, and invalid uploads', async () => {
  const pestRes = await fetch(`${baseUrl}/api/v1/smart-farming/pest-identify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ crop_name: 'Tomato', symptoms: '' }),
  });
  assert.equal(pestRes.status, 400);

  const soilRes = await fetch(`${baseUrl}/api/v1/smart-farming/soil-analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ph: 15, nitrogen: 100, phosphorus: 20, potassium: 50 }),
  });
  assert.equal(soilRes.status, 400);

  const form = new FormData();
  form.append('cropName', 'Tomato');
  form.append('file', new Blob(['not-an-image'], { type: 'text/plain' }), 'fake.txt');
  const uploadRes = await fetch(`${baseUrl}/api/v1/smart-farming/disease-detect`, {
    method: 'POST',
    body: form,
  });
  assert.equal(uploadRes.status, 400);
  const json = await uploadRes.json();
  assert.equal(json.success, false);
  assert.equal(json.error.code, 'INVALID_FILE_TYPE');
});
