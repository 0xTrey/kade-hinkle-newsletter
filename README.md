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

`functions/api/subscribe.js` expects Cloudflare KV bindings named `SUBSCRIBERS` and `SIGNUP_RATE_LIMITER`. It normalizes and validates addresses, requires explicit consent, hashes the address for the KV key, treats duplicate signups idempotently, and applies a per-IP request limit before writing. The endpoint fails closed when either binding is missing.

Before the first deployment:

1. Create a Cloudflare KV namespace for subscribers.
2. Bind it to the Pages project as `SUBSCRIBERS` in production and preview.
3. Provision the Cloudflare Workers Rate Limiting namespace `1001` for this project and bind it as `SIGNUP_RATE_LIMITER` in production and preview. The configuration allows 5 signup attempts per IP per 60 seconds. Wrangler 4.36 or newer is required for the rate-limit binding.
3. Run the API checks before deploying.

Until the binding exists, the endpoint deliberately returns `503 Signup storage is not configured yet`; it never pretends to collect an address.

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
