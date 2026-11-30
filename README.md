# kadehinkle.com newsletter landing page

A responsive, editorial landing page for Kade Hinkle's outbound newsletter. The project uses Vite, Cloudflare Pages Functions, and a Cloudflare KV-backed signup endpoint.

## Local development

```bash
npm install
npm run dev
```

Production build and API checks:

```bash
npm run check
npm run build
```

## Signup storage

`functions/api/subscribe.js` requires the `SUBSCRIBERS` KV binding and the `SIGNUP_RATE_LIMITER` Rate Limiting binding. It validates addresses and consent, hashes the KV key, treats duplicates idempotently, and limits requests per IP before KV access. The endpoint returns `503` if either binding is missing.

Before deploying this change:

1. Keep the existing `SUBSCRIBERS` KV binding in production and preview.
2. Confirm `7312049` is an account-unique Rate Limiting namespace ID. The Wrangler configuration defines `SIGNUP_RATE_LIMITER` at 5 requests per IP per 60 seconds. Wrangler 4.36 or newer is required.
3. Run `npm run check` and verify the Rate Limiting binding in a preview deployment before production release.

The limit is approximate and local to each Cloudflare location. Email verification is a separate follow-up before treating signups as confirmed subscribers.

## Production deployment

The site is deployed on Cloudflare Pages:

- Primary: [https://kadehinkle.com](https://kadehinkle.com)
- `www`: [https://www.kadehinkle.com](https://www.kadehinkle.com)
- Pages origin: [https://kade-hinkle-newsletter.pages.dev](https://kade-hinkle-newsletter.pages.dev)

Deploy the current production build with:

```bash
npm run deploy
```

The ambient `CLOUDFLARE_API_TOKEN` on this workstation lacks Pages permissions, so the deployment script intentionally unsets it and uses the authenticated Wrangler OAuth session. The production Pages project has a KV namespace bound as `SUBSCRIBERS`; keep that binding intact on future deployments.

## Research

The positioning brief, identity disambiguation, claims, and source links live in [RESEARCH.md](./RESEARCH.md).
