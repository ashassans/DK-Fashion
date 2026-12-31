# REST API Documentation (`/api/v1`)

All endpoints return a consistent JSON envelope:

```json
{
  "success": true,
  "message": "Human-readable status",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
}
```

Errors return:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "sale_price", "message": "Sale price must be strictly lower than regular price" }]
}
```

## Authentication

Pass a scoped Bearer token generated in **Admin → API & Tokens** (or via `scripts/generate-api-token.ts`):

```http
Authorization: Bearer mk_live_xxxxxxxxxxxxxxxxxxxxxxxx
```

Only the **SHA-256 hash** is stored in the database. Tokens support expiration, revocation, permission scopes (`products:read`, `products:write`, `categories:read`, `categories:write`, `uploads:write`, `orders:read`, `orders:write`, `stats:read`, `*`), sliding-window rate limiting (`60 req/min`), and request logging.

## Status Codes

| Code | Meaning |
| --- | --- |
| 200 | OK |
| 201 | Created |
| 400 | Bad Request / malformed query |
| 401 | Missing, invalid, expired, or revoked Bearer token |
| 403 | Valid token lacks required scope (or origin check failed) |
| 404 | Resource not found |
| 409 | Conflict (duplicate SKU/slug or category still referenced) |
| 422 | Zod validation error or rejected upload signature |
| 429 | Rate limit exceeded (`X-RateLimit-*` headers returned) |
| 500 | Unexpected server error |

## Endpoints

### Products

#### `GET /api/v1/products`
Scope: `products:read`

Query params: `page`, `limit` (max 100), `search`, `category` (id/slug/name), `status` (`draft|published|archived`), `sku`, `featured` (`true|false`), `size`, `color`, `sort` (`newest|price_asc|price_desc|name_asc|stock_asc`).

```bash
curl -H "Authorization: Bearer $API_TOKEN" \
  "http://localhost:3000/api/v1/products?status=published&limit=10"
```

#### `POST /api/v1/products`
Scope: `products:write`

```bash
curl -X POST http://localhost:3000/api/v1/products \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Boxy Selvedge Overshirt",
    "description": "Heavyweight 12oz cotton overshirt with tonal corozo buttons.",
    "sku": "MK-OS-099",
    "category_id": "cat_outerwear",
    "regular_price": 5900,
    "sale_price": 4950,
    "stock_quantity": 16,
    "status": "published",
    "sizes": ["S", "M", "L", "XL"],
    "colors": ["Charcoal", "Sand"],
    "images": [{ "url": "/uploads/example.jpg", "public_id": "local_example", "alt_text": "Overshirt front" }]
  }'
```

#### `GET /api/v1/products/:id`
Scope: `products:read` — accepts product `id`, `slug`, or `SKU`.

#### `PUT /api/v1/products/:id`
Scope: `products:write` — partial or full update of fields, images, sizes, colors, or variants.

#### `PATCH /api/v1/products/:id/status`
Scope: `products:write` — body: `{ "status": "published" | "draft" | "archived" }`.

#### `DELETE /api/v1/products/:id`
Scope: `products:write` — safely **archives** the product if referenced by existing order items; otherwise deletes it cleanly.

### Categories

- `GET /api/v1/categories` (`categories:read`)
- `POST /api/v1/categories` (`categories:write`)
- `PUT /api/v1/categories/:id` (`categories:write`)
- `DELETE /api/v1/categories/:id` (`categories:write`) — returns `409` if products reference the category.

### Uploads

#### `POST /api/v1/uploads`
Scope: `uploads:write`

Accepts `multipart/form-data` binary image with field name `file`. Validates MIME type (`image/jpeg`, `image/png`, `image/webp`, `image/gif`), **magic-byte signature**, and max size **5 MB**. Rejects arbitrary URL fetches.

```bash
curl -X POST http://localhost:3000/api/v1/uploads \
  -H "Authorization: Bearer $API_TOKEN" \
  -F "file=@./lookbook.jpg"
```

Response (`201`):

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

### Orders & Dashboard Stats

- `GET /api/v1/orders?page=1&limit=20&status=pending&search=` (`orders:read`)
- `GET /api/v1/orders/:id` (`orders:read` — accepts `id` or `orderNumber`)
- `PATCH /api/v1/orders/:id/status` (`orders:write` — `{ "order_status": "confirmed" }`; setting `cancelled` restores stock)
- `GET /api/v1/dashboard/stats` (`stats:read`)
