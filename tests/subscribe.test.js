import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/api/subscribe.js';

const createKv = () => {
  const values = new Map();
  return {
    values,
    async get(key) { return values.get(key) ?? null; },
    async put(key, value) { values.set(key, value); },
  };
};

const createLimiter = ({ success = true } = {}) => ({
  calls: [],
  async limit(input) {
    this.calls.push(input);
    return { success };
  },
});

const request = (body, method = 'POST') =>
  new Request('https://kadehinkle.com/api/subscribe', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });

test('stores a normalized subscriber without exposing the email in the KV key', async () => {
  const kv = createKv();
  const response = await onRequest({
    request: request({ email: ' Kade.Fan@Example.com ', consent: true, source: 'test' }),
    env: { SUBSCRIBERS: kv, SIGNUP_RATE_LIMITER: createLimiter() },
  });
  const payload = await response.json();

  assert.equal(response.status, 201);
  assert.deepEqual(payload, { ok: true, alreadySubscribed: false });
  assert.equal(kv.values.size, 1);

  const [key, value] = kv.values.entries().next().value;
  assert.match(key, /^subscriber:[a-f0-9]{64}$/);
  assert.equal(JSON.parse(value).email, 'kade.fan@example.com');
});

test('returns success without duplicating an existing subscriber', async () => {
  const kv = createKv();
  const context = {
    request: request({ email: 'rep@example.com', consent: true }),
    env: { SUBSCRIBERS: kv, SIGNUP_RATE_LIMITER: createLimiter() },
  };

  await onRequest(context);
  const response = await onRequest({ ...context, request: request({ email: 'rep@example.com', consent: true }) });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, alreadySubscribed: true });
  assert.equal(kv.values.size, 1);
});

test('rejects invalid email and missing consent', async () => {
  const kv = createKv();
  const invalidEmail = await onRequest({
    request: request({ email: 'not-an-email', consent: true }),
    env: { SUBSCRIBERS: kv, SIGNUP_RATE_LIMITER: createLimiter() },
  });
  const missingConsent = await onRequest({
    request: request({ email: 'rep@example.com', consent: false }),
    env: { SUBSCRIBERS: kv, SIGNUP_RATE_LIMITER: createLimiter() },
  });

  assert.equal(invalidEmail.status, 400);
  assert.equal(missingConsent.status, 400);
  assert.equal(kv.values.size, 0);
});

test('fails clearly before the production KV binding is configured', async () => {
  const response = await onRequest({
    request: request({ email: 'rep@example.com', consent: true }),
    env: {},
  });

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'Signup storage is not configured yet.' });
});

test('fails closed when signup rate limiting is not configured', async () => {
  const response = await onRequest({
    request: request({ email: 'rep@example.com', consent: true }),
    env: { SUBSCRIBERS: createKv() },
  });

  assert.equal(response.status, 503);
});

test('rejects requests after the per-IP rate limit', async () => {
  const kv = createKv();
  const limiter = createLimiter({ success: false });
  const response = await onRequest({
    request: new Request('https://kadehinkle.com/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7' },
      body: JSON.stringify({ email: 'rep@example.com', consent: true }),
    }),
    env: { SUBSCRIBERS: kv, SIGNUP_RATE_LIMITER: limiter },
  });

  assert.equal(response.status, 429);
  assert.equal(kv.values.size, 0);
  assert.deepEqual(limiter.calls, [{ key: 'subscribe:203.0.113.7' }]);
});

