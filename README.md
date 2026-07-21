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

`functions/api/subscribe.js` expects a Cloudflare KV binding named `SUBSCRIBERS`. It normalizes and validates addresses, requires explicit consent, hashes the address for the KV key, treats duplicate signups idempotently, and includes a honeypot field.

Before the first deployment:

1. Create a Cloudflare KV namespace for subscribers.
2. Bind it to the Pages project as `SUBSCRIBERS` in production and preview.
3. Run the API checks before deploying.

Until the binding exists, the endpoint deliberately returns `503 Signup storage is not configured yet`; it never pretends to collect an address.

## Deployment checkpoint

The repository is Cloudflare-ready but deployment and domain attachment are intentionally separate actions:

```bash
npm run deploy
```

The ambient `CLOUDFLARE_API_TOKEN` on this workstation lacks Pages permissions, so the deployment script intentionally unsets it and uses the authenticated Wrangler OAuth session.

After creating the Pages project, attach `kadehinkle.com` and `www.kadehinkle.com` as custom domains. Do not infer that a successful build or Pages deployment means DNS is attached.

## Research

The positioning brief, identity disambiguation, claims, and source links live in [RESEARCH.md](./RESEARCH.md).

