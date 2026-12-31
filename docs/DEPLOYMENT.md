# Deployment & Environment Guide

## 1. Environment Variables (`.env`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `APP_URL` / `NEXT_PUBLIC_APP_URL` | Yes | Public URL of the storefront & API |
| `ADMIN_EMAIL` | Optional | Bootstraps initial admin account on first start |
| `ADMIN_PASSWORD` | Optional | Min 8 chars. If unset, `/admin` shows a one-time setup claim form |
| `N8N_API_TOKEN_HASH` | Optional | SHA-256 hex digest seeded into `api_tokens` (never plaintext) |
| `DATABASE_URL` | External PG | Neon PostgreSQL connection string when deploying outside the demo runtime |
| `BETTER_AUTH_SECRET` | External PG | High-entropy secret for session signing in production Next.js deployment |
| `BETTER_AUTH_URL` | External PG | Base URL for auth callbacks |
| `CLOUDINARY_CLOUD_NAME` | Optional | Enables Cloudinary uploads instead of local `./uploads/` |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret |

**Do NOT put `TELEGRAM_BOT_TOKEN` or `TELEGRAM_ADMIN_ID` in this app's `.env`.** Those live strictly in n8n.

## 2. Running Scripts

```bash
# Bootstrap or update admin password securely via CLI (never hardcoded)
npx tsx scripts/seed-admin.ts

# Generate a new Bearer token (prints plaintext ONCE, stores SHA-256 hash)
npx tsx scripts/generate-api-token.ts "n8n Production Bot"

# Run unit tests
npm test

# Typecheck & production build
npm run lint
npm run build
npm start
```

## 3. Deploying with Neon PostgreSQL (Production Schema)

This workspace demo persists data transactionally to `data/store.json` because external database provisioning was declined. When moving to a dedicated Neon PostgreSQL instance:

1. Execute `docs/schema.sql` against your Neon database (or translate to Drizzle migrations).
2. Configure `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `CLOUDINARY_*` secrets in your hosting platform.
3. Import `docs/n8n-workflow.json` into your external n8n instance and set `STORE_API_BASE_URL` and Bearer credentials.

## 4. Security Checklist

- Change/claim admin credentials before sharing publicly.
- Issue least-privilege Bearer tokens with expiry dates for automation bots.
- Rotate tokens immediately in **Admin → API & Tokens** if compromised.
- Restrict `POST /api/v1/uploads` at your CDN/reverse proxy to `<= 5 MB` request bodies.
- Verify HTTPS is enforced so `HttpOnly; Secure; SameSite=None; Partitioned` cookies transmit only over TLS.
