const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const createSubscriberKey = async (email) => {
  const bytes = new TextEncoder().encode(email);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `subscriber:${hash}`;
};

export const onRequest = async ({ request, env }) => {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405);
  }

  if (!env.SUBSCRIBERS) {
    return json({ error: 'Signup storage is not configured yet.' }, 503);
  }

  if (!env.SIGNUP_RATE_LIMITER) {
    return json({ error: 'Signup protection is not configured yet.' }, 503);
  }

  const ipAddress = request.headers.get('CF-Connecting-IP') || 'unknown';
  const { success } = await env.SIGNUP_RATE_LIMITER.limit({ key: `subscribe:${ipAddress}` });

  if (!success) {
    return json({ error: 'Too many signup attempts. Try again later.' }, 429);
  }

  let payload;

  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Send a valid JSON request.' }, 400);
  }

  // A filled honeypot is treated as success so bots do not learn the trap.
  if (payload.company) {
    return json({ ok: true });
  }

  const email = normalizeEmail(payload.email);

  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return json({ error: 'Enter a valid email address.' }, 400);
  }

  if (payload.consent !== true) {
    return json({ error: 'Consent is required to subscribe.' }, 400);
  }

  const key = await createSubscriberKey(email);
  const existing = await env.SUBSCRIBERS.get(key);

  if (existing) {
    return json({ ok: true, alreadySubscribed: true });
  }

  await env.SUBSCRIBERS.put(
    key,
    JSON.stringify({
      email,
      subscribedAt: new Date().toISOString(),
      consent: true,
      source: String(payload.source || 'kadehinkle.com').slice(0, 80),
    }),
  );

  return json({ ok: true, alreadySubscribed: false }, 201);
};

