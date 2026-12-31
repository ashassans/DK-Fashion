# Telegram Bot Setup Guide (External n8n Only)

> **Security Rule**: `TELEGRAM_BOT_TOKEN` and `TELEGRAM_ADMIN_ID` belong **exclusively in your external n8n instance**. Never add them to this website's `.env` or source code.

## 1. Create the Bot with BotFather

1. Open Telegram and message `@BotFather`.
2. Send `/newbot`, choose a display name (e.g., `Maison Kāla Admin Bot`) and username ending in `bot`.
3. Store the returned token only inside n8n's **Telegram API** credential.

## 2. Obtain Your Admin Telegram ID

1. Message `@userinfobot` on Telegram to get your numeric `id`.
2. Save it in n8n as `TELEGRAM_ADMIN_ID`.
3. Make the very first node after **Telegram Trigger** an **IF** node verifying:
   `String($json.message.from.id) === String($env.TELEGRAM_ADMIN_ID)`
   Drop or reply `"Unauthorized"` for all other users.

## 3. Supported Bot Commands

| Command | Behavior |
| --- | --- |
| `/start` | Greeting and quick status check (`GET /api/v1/dashboard/stats`) |
| `/help` | Full command list and `/addproduct` walkthrough |
| `/addproduct` | Starts stateful conversation collecting Name → Price → Sale Price (`skip`) → Category → SKU → Stock → Sizes → Colors → Description → Photos (1 or more) → `/done` |
| `/done` | Resolves category ID, submits `POST /api/v1/products`, replies with Name, SKU, Regular/Sale Price (৳), Stock, Image Count, Status |
| `/cancel` | Clears in-progress product draft safely |
| `/products` | Paginated product list (`GET /api/v1/products?limit=10`) |
| `/product SKU` | Detailed lookup (`GET /api/v1/products/:sku`) |
| `/updateproduct SKU` | Guided field update (`PUT /api/v1/products/:id`) |
| `/deleteproduct SKU` | Asks inline confirmation (`CONFIRM DELETE <SKU>`) before calling `DELETE /api/v1/products/:id` |
| `/orders` | Recent orders (`GET /api/v1/orders?limit=10`) |
| `/order ID` | Full order summary by `orderNumber` or `id` |
| `/stats` | Revenue, pending orders, low-stock count (`GET /api/v1/dashboard/stats`) |

## 4. Conversation State Persistence

Use n8n's workflow static data (`$getWorkflowStaticData('global')`), Redis, or PostgreSQL to map `chatId -> draftProduct` across messages. Expire stale drafts after 30 minutes of inactivity.

## 5. Destructive Action Confirmation

Before deleting/archiving a product or cancelling an order, send Telegram inline keyboard buttons:
- `Confirm Delete` (`callback_data: confirm_del:<SKU>`)
- `Cancel` (`callback_data: cancel_action`)

Only execute `DELETE /api/v1/products/:id` after receiving the confirmed callback from `TELEGRAM_ADMIN_ID`.
