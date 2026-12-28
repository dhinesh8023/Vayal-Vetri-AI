import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/index.js';
import {
  detectLanguage,
  extractCropKey,
  extractQuantityKg,
  detectIntent,
} from '../src/routes/assistant.js';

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

test('Assistant NLP helpers detect Tamil, English, Thanglish crops, quantities & intents', () => {
  assert.equal(detectLanguage('நான் 500 கிலோ தக்காளி விற்க வேண்டும்', 'en'), 'ta');
  assert.equal(detectLanguage('500 kilo thakkali entha sandhai', undefined), 'ta');
  assert.equal(extractCropKey('500 kilo thakkali vikkalam'), 'Tomato');
  assert.equal(extractCropKey('vengayam vilai enna'), 'Onion');
  assert.equal(extractCropKey('nel rate today'), 'Paddy');
  assert.equal(extractQuantityKg('500 kilo thakkali'), 500);
  assert.equal(extractQuantityKg('2 quintal paddy'), 200);
  assert.equal(detectIntent('What government scheme subsidy for farmers?'), 'scheme');
  assert.equal(detectIntent('whitefly pest marundhu enna'), 'pest');
  assert.equal(detectIntent('fertilizer npk urea dosage'), 'fertilizer');
  assert.equal(detectIntent('drip irrigation tip'), 'irrigation');
  assert.equal(detectIntent('today rain mazhai forecast'), 'weather');
  assert.equal(detectIntent('500 kg tomato best market'), 'market');
});

test('/api/v1/assistant/ask returns verified uncertainty guard for schemes & auth guard for history', async () => {
  const schemeRes = await fetch(`${baseUrl}/api/v1/assistant/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Tell me PM Kisan subsidy scheme rules',
      language: 'en',
    }),
  });
  assert.equal(schemeRes.status, 200);
  const schemeJson = await schemeRes.json();
  assert.equal(schemeJson.intent, 'scheme');
  assert.equal(schemeJson.expertVerificationRecommended, true);
  assert.ok(schemeJson.sourceReference);

  const histRes = await fetch(`${baseUrl}/api/v1/assistant/history`);
  assert.equal(histRes.status, 401);
});
