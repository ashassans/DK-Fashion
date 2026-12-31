# Maison Kāla — API Setup Guide for n8n

This README walks you through connecting an external **n8n** instance to the **Maison Kāla** REST API (`/api/v1/*`) so your Telegram bot or automation workflows can upload product images, manage catalog items, inspect orders, and fetch store stats.

> **Architecture Boundary**: This website contains **no Telegram or n8n runtime logic**. All bot triggers, command routing, conversation state, and Telegram credentials live exclusively inside your external **n8n** instance. The website only exposes secured REST endpoints under `/api/v1/*`.

---

## Quick Overview

```text
Telegram User
   │
   ▼
External n8n Workflow
   ├─ Verify sender ID === TELEGRAM_ADMIN_ID
   ├─ Manage /addproduct draft state in n8n
   ├─ Download Telegram photo binaries (getFile → Download File)
   ├─ POST /api/v1/uploads   (multipart/form-data, field: "file")
   ├─ GET  /api/v1/categories (resolve category name → category_id)
   ├─ POST /api/v1/products  (create draft or published product)
   └─ Reply to Telegram with formatted summary or validation errors
```

---

## 1. Prerequisites

- A running **Maison Kāla** storefront (e.g., `http://localhost:3000` locally or `https://your-store-domain.com` in production).
- A running **n8n** instance (self-hosted or n8n Cloud) that can reach your store's base URL over HTTPS (or HTTP on the same local network).
- *(Optional, for Telegram bot)* A bot token from `@BotFather` and your numeric Telegram user ID from `@userinfobot`.

---

## 2. Generate a Scoped API Bearer Token

Tokens are prefixed with `mk_live_`. Only the **SHA-256 hash** is stored by the server—the plaintext token is shown **once** at creation time.

### Option A: Admin Console (Recommended)

1. Open `/admin` in your browser.
   - On first run, complete the one-time **Claim Admin Account** form to create your administrator login (there are no hardcoded default passwords).
2. Sign in and navigate to **API & Tokens**.
3. Click to create a new token:
   - **Label**: e.g., `n8n Production Bot`
   - **Expiration**: choose an expiry window (e.g., 90 days)
   - **Scopes** (enable only what your workflow needs):
     - `products:read` — list and look up products
     - `products:write` — create, update, change status, archive/delete products
     - `categories:read` — list categories to map names to IDs
     - `categories:write` — create, update, delete categories
     - `uploads:write` — upload binary product images (`multipart/form-data`)
     - `orders:read` — list and look up orders
     - `orders:write` — update order status (cancelling restores stock)
     - `stats:read` — read store dashboard metrics
4. **Copy the `mk_live_...` token immediately.** You cannot view it again.

### Option B: CLI Script

Run from the project root to create a 90-day token directly in the store database:

```bash
npx tsx scripts/generate-api-token.ts "n8n CLI Token"
```

The script prints the plaintext token once and writes only its SHA-256 hash. Default CLI scopes are: `products:read`, `products:write`, `categories:read`, `uploads:write`, `orders:read`, `stats:read`. *(Add `categories:write` or `orders:write` via `/admin` if your workflow needs them.)*

### Option C: Environment Hash Bootstrap

If you pre-generate a token and want the server to seed it on startup, place **only its SHA-256 hex digest** in the website's `.env`:

```env
N8N_API_TOKEN_HASH=<64-char-sha256-hex-digest>
```

Never commit or store the plaintext token in the website repository or `.env`.

---

## 3. Configure Credentials & Variables in n8n

All external automation secrets belong **only in n8n**—never in the website's `.env`.

### Environment Variables (in n8n)

Set these in your n8n environment (Docker env, `.env`, or n8n Cloud variables):

```env
STORE_API_BASE_URL=https://your-store-domain.com
TELEGRAM_ADMIN_ID=123456789
```

> Do **not** include a trailing slash on `STORE_API_BASE_URL`.

### HTTP Header Auth Credential (in n8n)

1. Go to **Credentials → New Credential → Header Auth**.
2. Name it: `Maison Kala API Bearer`
3. Set:
   - **Name**: `Authorization`
   - **Value**: `Bearer mk_live_<your_token_here>`
4. Save. Attach this credential to every HTTP Request node targeting `/api/v1/*`.

### Telegram API Credential (in n8n, optional)

1. Go to **Credentials → New Credential → Telegram API**.
2. Paste your `TELEGRAM_BOT_TOKEN` from `@BotFather`.
3. Never add `TELEGRAM_BOT_TOKEN` or `TELEGRAM_ADMIN_ID` to the Maison Kāla website.

---

## 4. Verify API Connectivity (`curl` Smoke Tests)

Before building nodes in n8n, verify your token and base URL:

```bash
export STORE_API_BASE_URL="https://your-store-domain.com"
export API_TOKEN="mk_live_<your_token_here>"

# 1. Confirm missing token is rejected (expects HTTP 401)
curl -i "$STORE_API_BASE_URL/api/v1/categories"

# 2. List categories (expects HTTP 200)
curl -sS -H "Authorization: Bearer $API_TOKEN" \
  "$STORE_API_BASE_URL/api/v1/categories"

# 3. Fetch dashboard stats (expects HTTP 200)
curl -sS -H "Authorization: Bearer $API_TOKEN" \
  "$STORE_API_BASE_URL/api/v1/dashboard/stats"

# 4. Upload a test binary image (expects HTTP 201)
curl -sS -X POST "$STORE_API_BASE_URL/api/v1/uploads" \
  -H "Authorization: Bearer $API_TOKEN" \
  -F "file=@./sample.jpg"
```

Every successful response uses a consistent JSON envelope:

```json
{
  "success": true,
  "message": "Categories retrieved",
  "data": []
}
```

Every error response returns:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "sale_price", "message": "Sale price must be strictly lower than regular price" }]
}
```

---

## 5. Import the Starter Workflow

1. In n8n, open **Workflows → Import from File**.
2. Select [`docs/n8n-workflow.json`](./docs/n8n-workflow.json).
3. Attach your credentials:
   - **Telegram Trigger** & **Telegram Reply** → your `Telegram API` credential
   - **POST /api/v1/uploads**, **POST /api/v1/products**, **GET /api/v1/dashboard/stats** → your `Maison Kala API Bearer` Header Auth credential
4. Verify `STORE_API_BASE_URL` and `TELEGRAM_ADMIN_ID` are set in n8n's environment.
5. Make sure the **Verify Telegram Admin ID** IF node runs **first** so non-admin Telegram users are dropped immediately.
6. Test manually before toggling the workflow **Active**.

---

## 6. HTTP Request Node Configurations

In every HTTP Request node, open **Settings** and enable **On Error → Continue** (or **Never Error** in node options) so n8n still receives `{ success: false, message, errors[] }` on `4xx`/`429` responses and can reply clearly instead of crashing silently.

### A. List Categories (`GET /api/v1/categories`)
- **Required scope**: `categories:read`
- **Method**: `GET`
- **URL**: `={{ $env.STORE_API_BASE_URL }}/api/v1/categories`
- **Authentication**: Generic Credential Type → Header Auth (`Maison Kala API Bearer`)
- Use this to map a user's category name (case-insensitive) to `category.id` before creating a product.

### B. Upload Product Image Binary (`POST /api/v1/uploads`)
- **Required scope**: `uploads:write`
- **Method**: `POST`
- **URL**: `={{ $env.STORE_API_BASE_URL }}/api/v1/uploads`
- **Authentication**: Header Auth (`Maison Kala API Bearer`)
- **Send Body**: `true`
- **Body Content Type**: `Form-Data` (`multipart/form-data`)
- **Body Parameters**:
  - **Parameter Type**: `n8n Binary File`
  - **Name**: `file`
  - **Input Data Field Name**: `data` *(match the binary property name from your Telegram Download File node)*

**Upload Constraints**:
- Allowed types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`
- Server verifies both MIME type **and** file magic bytes
- Maximum file size: **5 MB** per upload
- **No arbitrary URL fetching** — always download the binary in n8n and POST it as `multipart/form-data`

**Response (`201 Created`)**:
```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "url": "/uploads/1735680000000-uuid.jpg",
    "public_id": "local_1735680000000-uuid",
    "mime_type": "image/jpeg",
    "size_bytes": 184320,
    "provider": "local"
  }
}
```
Save `{ "url": data.url, "public_id": data.public_id }` into your draft's `images` array. *(If Cloudinary env vars are configured on the website server, `url` will be a Cloudinary HTTPS URL and `provider` will be `"cloudinary"`.)*

### C. Create Product (`POST /api/v1/products`)
- **Required scope**: `products:write`
- **Method**: `POST`
- **URL**: `={{ $env.STORE_API_BASE_URL }}/api/v1/products`
- **Authentication**: Header Auth (`Maison Kala API Bearer`)
- **Send Body**: `true`
- **Specify Body**: `JSON`
- **JSON Body**:

```json
{
  "name": "Boxy Selvedge Overshirt",
  "description": "Heavyweight 12oz cotton overshirt with tonal corozo buttons.",
  "sku": "MK-OS-099",
  "category_id": "cat_outerwear",
  "regular_price": 5900,
  "sale_price": 4950,
  "stock_quantity": 16,
  "status": "published",
  "is_featured": false,
  "collectionTag": "new_arrival",
  "sizes": ["S", "M", "L", "XL"],
  "colors": ["Charcoal", "Sand"],
  "images": [
    {
      "url": "/uploads/1735680000000-uuid.jpg",
      "public_id": "local_1735680000000-uuid",
      "alt_text": "Boxy Selvedge Overshirt front"
    }
  ]
}
```

**Validation Rules**:
- `name`: 2–140 chars
- `description`: 5–5000 chars
- `sku`: 2–64 chars matching `^[A-Za-z0-9._-]+$` (must be unique; duplicate returns `409`)
- `category_id` (or `categoryId` / `categoryName`): accepts category ID, slug, or name
- `regular_price` (or `regularPrice`): positive number (BDT `৳`)
- `sale_price` (or `salePrice`): `null` or strictly lower than `regular_price`
- `stock_quantity` (or `stockQuantity`): integer ≥ 0 (default `0`)
- `status`: `"draft"` (default), `"published"`, or `"archived"`
- `collectionTag`: `"new_arrival"`, `"trending"`, `"best_seller"`, or `"standard"`

### D. Complete Endpoint Reference

| Method | Endpoint | Scope | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/v1/products` | `products:read` | Query: `page`, `limit` (max 100), `search`, `category`, `status`, `sku`, `featured`, `collection`, `size`, `color`, `sort` (`newest\|price_asc\|price_desc\|name_asc\|stock_asc`) |
| `POST` | `/api/v1/products` | `products:write` | Creates product with auto-generated variants from `sizes` × `colors` (or explicit `variants[]`) |
| `GET` | `/api/v1/products/:id` | `products:read` | Accepts `id`, `slug`, or `SKU` |
| `PUT` | `/api/v1/products/:id` | `products:write` | Partial or full update; accepts `id`, `slug`, or `SKU` |
| `PATCH` | `/api/v1/products/:id/status` | `products:write` | Body: `{ "status": "draft" \| "published" \| "archived" }`; accepts `id` or `SKU` |
| `DELETE` | `/api/v1/products/:id` | `products:write` | Safe delete: archives if linked to order items, otherwise deletes permanently; accepts `id` or `SKU` |
| `GET` | `/api/v1/categories` | `categories:read` | Returns all categories sorted with product counts |
| `POST` | `/api/v1/categories` | `categories:write` | Body: `{ "name", "slug"?, "description"?, "image_url"?, "sortOrder"? }` |
| `PUT` | `/api/v1/categories/:id` | `categories:write` | Partial update by category `id` |
| `DELETE` | `/api/v1/categories/:id` | `categories:write` | Returns `409` if products reference the category |
| `POST` | `/api/v1/uploads` | `uploads:write` | `multipart/form-data`, field name `file`, max 5 MB |
| `GET` | `/api/v1/orders` | `orders:read` | Query: `page`, `limit` (max 100), `status`, `search` |
| `GET` | `/api/v1/orders/:id` | `orders:read` | Accepts `id` or `orderNumber` |
| `PATCH` | `/api/v1/orders/:id/status` | `orders:write` | Body: `{ "order_status": "pending" \| "confirmed" \| "processing" \| "shipped" \| "delivered" \| "cancelled" }`; cancelling restores stock |
| `GET` | `/api/v1/dashboard/stats` | `stats:read` | Product, category, order, revenue, and low-stock totals |

---

## 7. Rate Limits & Status Codes

Each API token is rate-limited to **60 requests per minute** (sliding window). Responses include:
- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`

| Status | Cause | Recommended Action in n8n |
| --- | --- | --- |
| `200` / `201` | Success | Read `data` and reply to Telegram |
| `400` | Invalid query params or missing upload field | Log request parameters and fix node mapping |
| `401` | Missing, invalid, expired, or revoked Bearer token | Create a new token in `/admin` and update n8n Header Auth |
| `403` | Token lacks required scope for that endpoint | Issue a token with the required scope listed in the error message |
| `404` | Product, category, or order not found | Confirm the ID/SKU/slug via the list endpoint |
| `409` | Duplicate SKU/slug or category still in use | Prompt admin to pick a unique SKU/slug or reassign products |
| `422` | Zod validation error or rejected image file | Surface `errors[].field` + `errors[].message` back to admin |
| `429` | Exceeded 60 req/min | Add a Wait/retry with exponential backoff |
| `500` | Unexpected server error | Check website server logs and retry once |

Every API request (token name, method, path, status code, duration) is recorded and visible in **Admin → API & Tokens → Logs**.

---

## 8. Security Checklist

- [ ] Store `TELEGRAM_BOT_TOKEN` and `TELEGRAM_ADMIN_ID` **only in n8n**.
- [ ] Put an **IF** allowlist check immediately after the Telegram Trigger (`String($json.message?.from?.id || $json.callback_query?.from?.id || '') === String($env.TELEGRAM_ADMIN_ID)`).
- [ ] Always use **HTTPS** between n8n and the storefront in production.
- [ ] Assign **least-privilege scopes** and set an expiration date on every token.
- [ ] Require inline confirmation before triggering `DELETE /api/v1/products/:id` or cancelling orders (`order_status: "cancelled"`).
- [ ] Revoke compromised or unused tokens immediately in **Admin → API & Tokens**.
- [ ] Review `/api/v1` request logs periodically for unexpected `401`/`403`/`429` spikes.

---

## 9. Related Documentation

All reference files are located in [`/docs`](./docs) (and readable inside **Admin → API & Tokens**):

- [`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md) — Endpoint specifications and cURL examples
- [`docs/N8N_INTEGRATION.md`](./docs/N8N_INTEGRATION.md) — Concise integration flow and sample nodes
- [`docs/TELEGRAM_BOT_SETUP.md`](./docs/TELEGRAM_BOT_SETUP.md) — BotFather setup, command list, and confirmation patterns
- [`docs/openapi.json`](./docs/openapi.json) — OpenAPI 3.1 schema (importable into Postman/Insomnia)
- [`docs/n8n-workflow.json`](./docs/n8n-workflow.json) — Importable starter n8n workflow
- [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) — Environment and deployment guide
- [`docs/schema.sql`](./docs/schema.sql) — Production PostgreSQL schema DDL
