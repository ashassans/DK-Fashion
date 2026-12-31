# n8n Integration Guide

This website contains **zero Telegram or n8n runtime logic**. It only exposes secured REST APIs under `/api/v1/*`. External **n8n** orchestrates the Telegram bot, conversation state, binary photo downloads, and API calls.

## Architecture Flow

```text
Telegram Trigger
  → Verify Telegram Admin ID (strict allowlist)
  → Command Router (/start, /help, /addproduct, /done, /products, /product, /orders, /stats, ...)
  → For /addproduct:
      Collect Name, Price, Sale Price, Category, SKU, Stock, Sizes, Colors, Description
      Persist per-chat state inside n8n (Static Data / Redis / Postgres node)
      Download each Telegram photo binary (getFile → Download File)
      POST /api/v1/uploads (multipart/form-data, field: file)
      Collect returned { url, public_id }[]
      On /done: Resolve category name → category_id via GET /api/v1/categories
      POST /api/v1/products
      Check response envelope (success === true)
      Reply formatted summary or clear error message
```

## Required Credentials in n8n (NOT in this website)

- **Telegram Bot API**: `TELEGRAM_BOT_TOKEN`
- **Admin Gate Variable**: `TELEGRAM_ADMIN_ID` (numeric Telegram user ID)
- **HTTP Header Auth Credential**:
  - Name: `Authorization`
  - Value: `Bearer mk_live_<your_token_from_admin_console>`
- **Base URL**: `STORE_API_BASE_URL` (e.g., `https://your-domain.com`)

## Sample n8n HTTP Request Nodes

### 1. Upload Photo Binary (`POST /api/v1/uploads`)

- **Method**: `POST`
- **URL**: `={{ $env.STORE_API_BASE_URL }}/api/v1/uploads`
- **Authentication**: Predefined Header Auth (`Authorization: Bearer ...`)
- **Send Body**: `true`
- **Body Content Type**: `Form-Data`
- **Body Parameters**:
  - Parameter Type: `n8n Binary File`
  - Name: `file`
  - Input Data Field Name: `data`

### 2. List Categories (`GET /api/v1/categories`)

- **Method**: `GET`
- **URL**: `={{ $env.STORE_API_BASE_URL }}/api/v1/categories`
- Map the user's category name (case-insensitive) to `category.id` before calling `POST /products`.

### 3. Create Product (`POST /api/v1/products`)

- **Method**: `POST`
- **URL**: `={{ $env.STORE_API_BASE_URL }}/api/v1/products`
- **Body Content Type**: `JSON`
- **JSON Body**:

```json
{
  "name": "={{ $json.draft.name }}",
  "sku": "={{ $json.draft.sku }}",
  "category_id": "={{ $json.resolvedCategoryId }}",
  "regular_price": "={{ Number($json.draft.regularPrice) }}",
  "sale_price": "={{ $json.draft.salePrice ? Number($json.draft.salePrice) : null }}",
  "stock_quantity": "={{ Number($json.draft.stockQuantity) }}",
  "status": "published",
  "sizes": "={{ $json.draft.sizes }}",
  "colors": "={{ $json.draft.colors }}",
  "description": "={{ $json.draft.description }}",
  "images": "={{ $json.draft.images }}"
}
```

### 4. Error Handling Best Practices

- Enable **Never Error** on HTTP Request nodes so n8n reads `{ success: false, message, errors[] }`.
- Handle `401` (rotate token), `409` (duplicate SKU), `422` (display exact validation issue list to admin), and `429` (retry with exponential backoff).
- Never trust raw user input inside dynamic expressions or SQL queries.
