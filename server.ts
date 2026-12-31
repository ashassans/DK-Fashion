import dotenv from 'dotenv';
dotenv.config();

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';

import { storeDb, type StoredApiToken } from './server/db/store';
import {
  generateOpaqueToken,
  generateSessionId,
  hashPassword,
  SlidingWindowRateLimiter,
  slugify,
  verifyPassword,
} from './server/lib/security';
import {
  MAX_UPLOAD_BYTES,
  resolveSafeUploadPath,
  storeImageBuffer,
} from './server/lib/storage';
import {
  adminLoginSchema,
  adminSetupSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  contactSchema,
  formatZodErrors,
  inventoryAdjustSchema,
  newsletterSchema,
  orderListQuerySchema,
  orderStatusPatchSchema,
  productCreateSchema,
  productListQuerySchema,
  productStatusPatchSchema,
  productUpdateSchema,
  storeOrderCreateSchema,
  storeSettingsUpdateSchema,
  tokenCreateSchema,
} from './server/lib/validations';
import { calculateCartTotals, getEffectivePrice } from './src/lib/pricing';
import type { ApiScope, AuthUser, OrderStatus, ProductStatus } from './src/types/store';

const SESSION_COOKIE_NAME = 'mk_admin_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const apiRateLimiter = new SlidingWindowRateLimiter(60, 60_000); // 60 req/min per token/IP
const authRateLimiter = new SlidingWindowRateLimiter(15, 60_000); // 15 req/min per IP
const storeOrderRateLimiter = new SlidingWindowRateLimiter(20, 60_000);

interface AuthedRequest extends Request {
  adminUser?: AuthUser;
  apiToken?: StoredApiToken;
  authMode?: 'session' | 'bearer';
  requestStartMs?: number;
}

function sendOk<T>(
  res: Response,
  message: string,
  data?: T,
  status = 200,
  meta?: Record<string, unknown>,
): void {
  const payload: Record<string, unknown> = {
    success: true,
    message,
  };
  if (data !== undefined) payload['data'] = data;
  if (meta !== undefined) payload['meta'] = meta;
  res.status(status).json(payload);
}

function sendErr(
  res: Response,
  status: number,
  message: string,
  errors: Array<{ field?: string; message: string }> = [],
): void {
  res.status(status).json({
    success: false,
    message,
    errors,
  });
}

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0]!.trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function resolveCookieSession(req: Request): AuthUser | null {
  const sessionId = req.cookies?.[SESSION_COOKIE_NAME];
  if (!sessionId || typeof sessionId !== 'string') return null;

  return storeDb.read((db) => {
    const session = db.sessions.find((s) => s.id === sessionId);
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() <= Date.now()) return null;
    const user = db.users.find((u) => u.id === session.userId);
    if (!user || user.role !== 'admin') return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  });
}

function setSessionCookie(res: Response, sessionId: string): void {
  const expires = new Date(Date.now() + SESSION_TTL_MS);
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(sessionId)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${Math.floor(
      SESSION_TTL_MS / 1000,
    )}; Expires=${expires.toUTCString()}`,
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
  );
}

function checkSameOriginOrHeader(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0]?.trim();
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

function requireAdminSession(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = resolveCookieSession(req);
  if (!user) {
    sendErr(res, 401, 'Admin authentication required');
    return;
  }
  if (!checkSameOriginOrHeader(req)) {
    sendErr(res, 403, 'Invalid request origin');
    return;
  }
  req.adminUser = user;
  req.authMode = 'session';
  next();
}

function requireApiAccess(requiredScope: ApiScope) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const startMs = Date.now();
    req.requestStartMs = startMs;

    const ip = getClientIp(req);
    const authHeader = req.headers.authorization;
    let rateKey = `ip:${ip}`;

    const attachLogging = () => {
      res.on('finish', () => {
        storeDb.logApiRequest({
          tokenId: req.apiToken?.id ?? null,
          tokenName: req.apiToken?.name ?? (req.adminUser ? `Admin:${req.adminUser.email}` : null),
          method: req.method,
          path: req.originalUrl.split('?')[0] ?? req.path,
          statusCode: res.statusCode,
          ip,
          durationMs: Date.now() - startMs,
        });
      });
    };

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const rawToken = authHeader.slice('Bearer '.length).trim();
      if (!rawToken) {
        attachLogging();
        sendErr(res, 401, 'Missing Bearer token');
        return;
      }

      const tokenRecord = storeDb.verifyBearerToken(rawToken);
      if (!tokenRecord) {
        attachLogging();
        sendErr(res, 401, 'Invalid, expired, or revoked API token');
        return;
      }

      rateKey = `tok:${tokenRecord.id}`;
      const limitResult = apiRateLimiter.check(rateKey);
      res.setHeader('X-RateLimit-Limit', String(limitResult.limit));
      res.setHeader('X-RateLimit-Remaining', String(limitResult.remaining));
      res.setHeader('X-RateLimit-Reset', String(limitResult.resetAt));
      if (!limitResult.allowed) {
        attachLogging();
        sendErr(res, 429, 'Rate limit exceeded. Try again shortly.');
        return;
      }

      if (!storeDb.tokenHasScope(tokenRecord, requiredScope)) {
        attachLogging();
        sendErr(res, 403, `Token lacks required scope: ${requiredScope}`);
        return;
      }

      req.apiToken = tokenRecord;
      req.authMode = 'bearer';
      attachLogging();
      next();
      return;
    }

    // Fallback: verified admin cookie session for admin UI console
    const sessionUser = resolveCookieSession(req);
    if (sessionUser) {
      if (!checkSameOriginOrHeader(req)) {
        attachLogging();
        sendErr(res, 403, 'Invalid request origin');
        return;
      }
      const limitResult = apiRateLimiter.check(`usr:${sessionUser.id}`);
      res.setHeader('X-RateLimit-Limit', String(limitResult.limit));
      res.setHeader('X-RateLimit-Remaining', String(limitResult.remaining));
      res.setHeader('X-RateLimit-Reset', String(limitResult.resetAt));
      if (!limitResult.allowed) {
        attachLogging();
        sendErr(res, 429, 'Rate limit exceeded');
        return;
      }
      req.adminUser = sessionUser;
      req.authMode = 'session';
      attachLogging();
      next();
      return;
    }

    const anonLimit = apiRateLimiter.check(rateKey);
    res.setHeader('X-RateLimit-Limit', String(anonLimit.limit));
    res.setHeader('X-RateLimit-Remaining', String(anonLimit.remaining));
    res.setHeader('X-RateLimit-Reset', String(anonLimit.resetAt));
    attachLogging();
    sendErr(res, 401, 'Authentication required. Supply Authorization: Bearer <token>.');
  };
}

function normalizeImagesInput(
  images:
    | Array<
        | string
        | {
            url?: string;
            imageUrl?: string;
            publicId?: string;
            public_id?: string;
            altText?: string;
            alt_text?: string;
            sortOrder?: number;
          }
      >
    | undefined,
  productId: string,
  productName: string,
) {
  if (!images || images.length === 0) return [];
  return images.map((img, idx) => {
    if (typeof img === 'string') {
      return {
        id: `img_${crypto.randomUUID().slice(0, 10)}`,
        productId,
        imageUrl: img,
        publicId: `ext_${crypto.randomUUID().slice(0, 8)}`,
        altText: productName,
        sortOrder: idx,
      };
    }
    return {
      id: `img_${crypto.randomUUID().slice(0, 10)}`,
      productId,
      imageUrl: img.url || img.imageUrl || '',
      publicId: img.publicId || img.public_id || `ext_${crypto.randomUUID().slice(0, 8)}`,
      altText: img.altText || img.alt_text || productName,
      sortOrder: img.sortOrder ?? idx,
    };
  });
}

function normalizeVariantsInput(
  productId: string,
  baseSku: string,
  stockQuantity: number,
  sizes?: string[],
  colors?: string[],
  explicitVariants?: Array<{
    size: string;
    color: string;
    sku?: string;
    stockQuantity?: number;
    stock_quantity?: number;
  }>,
) {
  if (explicitVariants && explicitVariants.length > 0) {
    return explicitVariants.map((v) => ({
      id: `var_${crypto.randomUUID().slice(0, 10)}`,
      productId,
      size: v.size,
      color: v.color,
      sku:
        v.sku ||
        `${baseSku}-${v.size.toUpperCase()}-${v.color.slice(0, 3).toUpperCase()}`,
      stockQuantity: v.stockQuantity ?? v.stock_quantity ?? 0,
    }));
  }

  const sizeList = sizes && sizes.length > 0 ? Array.from(new Set(sizes)) : ['M', 'L'];
  const colorList = colors && colors.length > 0 ? Array.from(new Set(colors)) : ['Standard'];
  const combos = sizeList.length * colorList.length;
  const perCombo = Math.floor(stockQuantity / Math.max(1, combos));
  let remainder = stockQuantity % Math.max(1, combos);

  const result = [];
  for (const size of sizeList) {
    for (const color of colorList) {
      const qty = perCombo + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;
      result.push({
        id: `var_${crypto.randomUUID().slice(0, 10)}`,
        productId,
        size,
        color,
        sku: `${baseSku}-${size.toUpperCase()}-${color.slice(0, 3).toUpperCase()}`,
        stockQuantity: qty,
      });
    }
  }
  return result;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
});

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers (omitting X-Frame-Options for AI Studio preview iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: false, limit: '2mb' }));

  // Serve locally uploaded product images safely (path traversal confined)
  app.get('/uploads/:filename', (req, res) => {
    const resolved = resolveSafeUploadPath(req.params.filename);
    if (!resolved || !fs.existsSync(resolved)) {
      res.status(404).json({ success: false, message: 'File not found', errors: [] });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // ---------------------------------------------------------------------------
  // AUTH ROUTES (/api/auth/*) — Admin-only, no public signup
  // ---------------------------------------------------------------------------
  app.get('/api/auth/status', (req, res) => {
    const user = resolveCookieSession(req);
    sendOk(res, 'Auth status retrieved', {
      initialized: storeDb.hasAdmin(),
      envConfigured: storeDb.isEnvAdminConfigured(),
      authenticated: Boolean(user),
      user,
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    const limit = authRateLimiter.check(`setup:${getClientIp(req)}`);
    if (!limit.allowed) {
      sendErr(res, 429, 'Too many attempts. Please wait a minute.');
      return;
    }
    if (storeDb.hasAdmin() || storeDb.isEnvAdminConfigured()) {
      sendErr(res, 409, 'Admin account has already been initialized.');
      return;
    }

    const parsed = adminSetupSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }

    try {
      const { user, sessionId } = storeDb.transaction((db) => {
        if (db.users.length > 0) {
          throw new Error('ALREADY_INITIALIZED');
        }
        const now = new Date().toISOString();
        const newUser = {
          id: `usr_${crypto.randomUUID().slice(0, 8)}`,
          name: parsed.data.name,
          email: parsed.data.email.toLowerCase(),
          role: 'admin' as const,
          passwordHash: hashPassword(parsed.data.password),
          createdAt: now,
        };
        db.users.push(newUser);
        const sid = generateSessionId();
        db.sessions.push({
          id: sid,
          userId: newUser.id,
          expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
          createdAt: now,
        });
        return {
          user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            createdAt: newUser.createdAt,
          },
          sessionId: sid,
        };
      });

      setSessionCookie(res, sessionId);
      storeDb.logAdminActivity({
        userId: user.id,
        userEmail: user.email,
        action: 'admin.setup',
        resourceType: 'user',
        resourceId: user.id,
        details: 'Initialized first administrator account',
      });
      sendOk(res, 'Administrator account created and signed in.', { user }, 201);
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_INITIALIZED') {
        sendErr(res, 409, 'Admin account already exists.');
        return;
      }
      sendErr(res, 500, 'Failed to initialize administrator account.');
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const limit = authRateLimiter.check(`login:${getClientIp(req)}`);
    if (!limit.allowed) {
      sendErr(res, 429, 'Too many login attempts. Please wait a minute.');
      return;
    }

    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const candidate = storeDb.read((db) =>
      db.users.find((u) => u.email.toLowerCase() === email),
    );

    if (!candidate || !verifyPassword(parsed.data.password, candidate.passwordHash)) {
      sendErr(res, 401, 'Invalid email or password.');
      return;
    }

    const sessionId = generateSessionId();
    storeDb.transaction((db) => {
      db.sessions = db.sessions.filter(
        (s) => new Date(s.expiresAt).getTime() > Date.now(),
      );
      db.sessions.push({
        id: sessionId,
        userId: candidate.id,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
        createdAt: new Date().toISOString(),
      });
    });

    setSessionCookie(res, sessionId);
    const user: AuthUser = {
      id: candidate.id,
      name: candidate.name,
      email: candidate.email,
      role: candidate.role,
      createdAt: candidate.createdAt,
    };
    storeDb.logAdminActivity({
      userId: user.id,
      userEmail: user.email,
      action: 'admin.login',
      resourceType: 'session',
      resourceId: user.id,
      details: 'Signed into admin dashboard',
    });
    sendOk(res, 'Signed in successfully.', { user });
  });

  app.post('/api/auth/logout', (req, res) => {
    const sessionId = req.cookies?.[SESSION_COOKIE_NAME];
    if (sessionId && typeof sessionId === 'string') {
      storeDb.transaction((db) => {
        db.sessions = db.sessions.filter((s) => s.id !== sessionId);
      });
    }
    clearSessionCookie(res);
    sendOk(res, 'Signed out.');
  });

  app.get('/api/auth/me', requireAdminSession, (req: AuthedRequest, res) => {
    sendOk(res, 'Current session retrieved', { user: req.adminUser });
  });

  // ---------------------------------------------------------------------------
  // PUBLIC STOREFRONT ROUTES (/api/store/*)
  // ---------------------------------------------------------------------------
  app.get('/api/store/bootstrap', (_req, res) => {
    const settings = storeDb.read((db) => db.storeSettings);
    const categories = storeDb.listCategories(true);
    const published = storeDb.listProducts({
      page: 1,
      limit: 50,
      sort: 'newest',
      publicOnly: true,
    }).items;

    sendOk(res, 'Storefront data loaded', {
      settings,
      categories,
      products: published,
      newArrivals: published.filter((p) => p.collectionTag === 'new_arrival'),
      trending: published.filter((p) => p.collectionTag === 'trending'),
      bestSellers: published.filter((p) => p.collectionTag === 'best_seller'),
      featured: published.filter((p) => p.isFeatured),
    });
  });

  app.get('/api/store/products', (req, res) => {
    const parsed = productListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendErr(res, 400, 'Invalid query parameters', formatZodErrors(parsed.error.issues));
      return;
    }

    const result = storeDb.listProducts({
      page: parsed.data.page,
      limit: parsed.data.limit,
      search: parsed.data.search,
      category: parsed.data.category,
      sku: parsed.data.sku,
      featured: parsed.data.featured === undefined ? undefined : parsed.data.featured === 'true',
      collection: parsed.data.collection,
      size: parsed.data.size,
      color: parsed.data.color,
      sort: parsed.data.sort,
      publicOnly: true,
    });

    sendOk(res, 'Products fetched', result.items, 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  });

  app.get('/api/store/products/:slug', (req, res) => {
    const product = storeDb.findProductByIdentifier(req.params.slug);
    if (!product || product.status !== 'published') {
      sendErr(res, 404, 'Product not found');
      return;
    }
    const related = storeDb
      .listProducts({
        page: 1,
        limit: 8,
        category: product.categoryId,
        sort: 'newest',
        publicOnly: true,
      })
      .items.filter((p) => p.id !== product.id)
      .slice(0, 4);

    sendOk(res, 'Product retrieved', { product, related });
  });

  app.post('/api/store/orders', (req, res) => {
    const limit = storeOrderRateLimiter.check(`order:${getClientIp(req)}`);
    if (!limit.allowed) {
      sendErr(res, 429, 'Too many order submissions. Please wait a moment.');
      return;
    }

    const parsed = storeOrderCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Please check your checkout details.', formatZodErrors(parsed.error.issues));
      return;
    }

    try {
      const order = storeDb.transaction((db) => {
        const orderId = `ord_${crypto.randomUUID().slice(0, 10)}`;
        const seq = 1046 + db.orders.length;
        const orderNumber = `MK-${new Date().getFullYear()}-${seq}`;
        const now = new Date().toISOString();

        const computedItems = parsed.data.items.map((reqItem) => {
          const product = db.products.find(
            (p) => p.id === reqItem.productId && p.status === 'published',
          );
          if (!product) {
            throw new Error(`PRODUCT_NOT_FOUND:${reqItem.productId}`);
          }
          const variant = db.productVariants.find(
            (v) =>
              v.productId === product.id &&
              (reqItem.variantId ? v.id === reqItem.variantId : v.size === reqItem.size && v.color === reqItem.color),
          );
          if (product.stockQuantity < reqItem.quantity) {
            throw new Error(`INSUFFICIENT_STOCK:${product.name}`);
          }

          // Server-authoritative pricing (never trusts client price)
          const unitPrice = getEffectivePrice(product.regularPrice, product.salePrice);
          const image = db.productImages
            .filter((img) => img.productId === product.id)
            .sort((a, b) => a.sortOrder - b.sortOrder)[0];

          product.stockQuantity = Math.max(0, product.stockQuantity - reqItem.quantity);
          product.updatedAt = now;
          if (variant) {
            variant.stockQuantity = Math.max(0, variant.stockQuantity - reqItem.quantity);
          }

          return {
            id: `oi_${crypto.randomUUID().slice(0, 10)}`,
            orderId,
            productId: product.id,
            variantId: variant?.id ?? null,
            productName: product.name,
            productSku: variant?.sku ?? product.sku,
            productImage: image?.imageUrl ?? '',
            size: reqItem.size,
            color: reqItem.color,
            unitPrice,
            quantity: reqItem.quantity,
            lineTotal: unitPrice * reqItem.quantity,
          };
        });

        const settings = db.storeSettings;
        const totals = calculateCartTotals(
          computedItems,
          parsed.data.city,
          parsed.data.promoCode,
          settings.deliveryFeeDhaka,
          settings.deliveryFeeOutside,
          settings.freeDeliveryThreshold,
        );

        const newOrder = {
          id: orderId,
          orderNumber,
          customerName: parsed.data.customerName,
          customerPhone: parsed.data.customerPhone,
          customerEmail: parsed.data.customerEmail,
          shippingAddress: parsed.data.shippingAddress,
          city: parsed.data.city,
          notes: parsed.data.notes,
          promoCode: totals.promo.valid ? totals.promo.code : null,
          subtotal: totals.subtotal,
          discount: totals.discount,
          deliveryFee: totals.deliveryFee,
          total: totals.total,
          paymentMethod: parsed.data.paymentMethod,
          paymentStatus:
            parsed.data.paymentMethod === 'cod' ? ('unpaid' as const) : ('demo_paid' as const),
          orderStatus: 'pending' as const,
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(newOrder);
        db.orderItems.push(...computedItems);
        return { ...newOrder, items: computedItems };
      });

      sendOk(res, 'Demo order placed successfully.', order, 201);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('PRODUCT_NOT_FOUND:')) {
        sendErr(res, 404, 'One or more items in your cart are no longer available.');
        return;
      }
      if (err instanceof Error && err.message.startsWith('INSUFFICIENT_STOCK:')) {
        const name = err.message.split(':')[1] || 'item';
        sendErr(res, 409, `Insufficient stock for ${name}. Please adjust quantity.`);
        return;
      }
      sendErr(res, 500, 'Could not place demo order.');
    }
  });

  app.get('/api/store/orders/:orderNumber', (req, res) => {
    const order = storeDb.findOrderByIdentifier(req.params.orderNumber);
    if (!order) {
      sendErr(res, 404, 'Order not found');
      return;
    }
    sendOk(res, 'Order retrieved', {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      city: order.city,
      subtotal: order.subtotal,
      discount: order.discount,
      deliveryFee: order.deliveryFee,
      total: order.total,
      promoCode: order.promoCode,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      createdAt: order.createdAt,
      items: order.items,
    });
  });

  app.post('/api/store/newsletter', (req, res) => {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Please provide a valid email address.', formatZodErrors(parsed.error.issues));
      return;
    }
    const email = parsed.data.email.toLowerCase();
    storeDb.transaction((db) => {
      if (!db.newsletterSubscribers.some((s) => s.email === email)) {
        db.newsletterSubscribers.unshift({
          id: `sub_${crypto.randomUUID().slice(0, 8)}`,
          email,
          createdAt: new Date().toISOString(),
        });
      }
    });
    sendOk(res, 'You are subscribed to private drop alerts.', { email }, 201);
  });

  app.post('/api/store/contact', (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Please review your message fields.', formatZodErrors(parsed.error.issues));
      return;
    }
    storeDb.transaction((db) => {
      db.contactMessages.unshift({
        id: `msg_${crypto.randomUUID().slice(0, 8)}`,
        ...parsed.data,
        createdAt: new Date().toISOString(),
      });
    });
    sendOk(res, 'Message received. Our Dhaka studio team will reply shortly.', undefined, 201);
  });

  // ---------------------------------------------------------------------------
  // REST API v1 (/api/v1/*) — External n8n + Admin Dashboard
  // ---------------------------------------------------------------------------

  // GET /api/v1/products
  app.get('/api/v1/products', requireApiAccess('products:read'), (req, res) => {
    const parsed = productListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendErr(res, 400, 'Invalid query parameters', formatZodErrors(parsed.error.issues));
      return;
    }

    const result = storeDb.listProducts({
      page: parsed.data.page,
      limit: parsed.data.limit,
      search: parsed.data.search,
      category: parsed.data.category,
      status: parsed.data.status,
      sku: parsed.data.sku,
      featured: parsed.data.featured === undefined ? undefined : parsed.data.featured === 'true',
      collection: parsed.data.collection,
      size: parsed.data.size,
      color: parsed.data.color,
      sort: parsed.data.sort,
    });

    sendOk(res, 'Products retrieved', result.items, 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  });

  // POST /api/v1/products
  app.post('/api/v1/products', requireApiAccess('products:write'), (req: AuthedRequest, res) => {
    const parsed = productCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }

    const input = parsed.data;
    const regularPrice = input.regularPrice ?? input.regular_price!;
    const salePrice =
      input.salePrice !== undefined
        ? input.salePrice
        : input.sale_price !== undefined
        ? input.sale_price
        : null;
    const stockQuantity = input.stockQuantity ?? input.stock_quantity ?? 0;
    const isFeatured = input.isFeatured ?? input.is_featured ?? false;
    const shortDescription =
      input.shortDescription ?? input.short_description ?? input.description.slice(0, 140);

    try {
      const created = storeDb.transaction((db) => {
        const duplicateSku = db.products.find(
          (p) => p.sku.toLowerCase() === input.sku.toLowerCase(),
        );
        if (duplicateSku) {
          throw new Error('DUPLICATE_SKU');
        }

        const catTarget = (input.categoryId ?? input.category_id ?? input.categoryName ?? '').toLowerCase();
        const category = db.categories.find(
          (c) =>
            c.id.toLowerCase() === catTarget ||
            c.slug.toLowerCase() === catTarget ||
            c.name.toLowerCase() === catTarget,
        );
        if (!category) {
          throw new Error('CATEGORY_NOT_FOUND');
        }

        const id = `prod_${crypto.randomUUID().slice(0, 10)}`;
        let baseSlug = slugify(input.slug || input.name);
        if (db.products.some((p) => p.slug === baseSlug)) {
          baseSlug = `${baseSlug}-${id.slice(-4)}`;
        }
        const now = new Date().toISOString();

        const row = {
          id,
          name: input.name,
          slug: baseSlug,
          description: input.description,
          shortDescription,
          sku: input.sku.toUpperCase(),
          categoryId: category.id,
          regularPrice,
          salePrice,
          stockQuantity,
          status: input.status as ProductStatus,
          isFeatured,
          collectionTag: input.collectionTag ?? 'new_arrival',
          createdAt: now,
          updatedAt: now,
        };

        db.products.unshift(row);
        const images = normalizeImagesInput(input.images, id, input.name);
        db.productImages.push(...images);

        const variants = normalizeVariantsInput(
          id,
          row.sku,
          stockQuantity,
          input.sizes,
          input.colors,
          input.variants,
        );
        db.productVariants.push(...variants);

        return storeDb.hydrateProduct(row, db);
      });

      if (req.adminUser) {
        storeDb.logAdminActivity({
          userId: req.adminUser.id,
          userEmail: req.adminUser.email,
          action: 'product.create',
          resourceType: 'product',
          resourceId: created.id,
          details: `Created ${created.name} (${created.sku})`,
        });
      }

      sendOk(res, 'Product created successfully', created, 201);
    } catch (err) {
      if (err instanceof Error && err.message === 'DUPLICATE_SKU') {
        sendErr(res, 409, `A product with SKU "${input.sku}" already exists.`);
        return;
      }
      if (err instanceof Error && err.message === 'CATEGORY_NOT_FOUND') {
        sendErr(res, 404, 'Referenced category was not found.');
        return;
      }
      sendErr(res, 500, 'Failed to create product.');
    }
  });

  // GET /api/v1/products/:id
  app.get('/api/v1/products/:id', requireApiAccess('products:read'), (req, res) => {
    const product = storeDb.findProductByIdentifier(req.params.id);
    if (!product) {
      sendErr(res, 404, 'Product not found');
      return;
    }
    sendOk(res, 'Product retrieved', product);
  });

  // PUT /api/v1/products/:id
  app.put('/api/v1/products/:id', requireApiAccess('products:write'), (req: AuthedRequest, res) => {
    const parsed = productUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }
    const input = parsed.data;

    try {
      const updated = storeDb.transaction((db) => {
        const needle = req.params.id.toLowerCase();
        const row = db.products.find(
          (p) =>
            p.id.toLowerCase() === needle ||
            p.sku.toLowerCase() === needle ||
            p.slug.toLowerCase() === needle,
        );
        if (!row) throw new Error('NOT_FOUND');

        if (input.sku && input.sku.toLowerCase() !== row.sku.toLowerCase()) {
          if (db.products.some((p) => p.id !== row.id && p.sku.toLowerCase() === input.sku!.toLowerCase())) {
            throw new Error('DUPLICATE_SKU');
          }
          row.sku = input.sku.toUpperCase();
        }

        const catTarget = input.categoryId ?? input.category_id;
        if (catTarget) {
          const cat = db.categories.find(
            (c) =>
              c.id.toLowerCase() === catTarget.toLowerCase() ||
              c.slug.toLowerCase() === catTarget.toLowerCase() ||
              c.name.toLowerCase() === catTarget.toLowerCase(),
          );
          if (!cat) throw new Error('CATEGORY_NOT_FOUND');
          row.categoryId = cat.id;
        }

        if (input.name !== undefined) row.name = input.name;
        if (input.slug !== undefined) row.slug = slugify(input.slug);
        if (input.description !== undefined) row.description = input.description;
        if (input.shortDescription !== undefined || input.short_description !== undefined) {
          row.shortDescription = (input.shortDescription ?? input.short_description)!;
        }

        const nextRegular = input.regularPrice ?? input.regular_price ?? row.regularPrice;
        const nextSale =
          input.salePrice !== undefined
            ? input.salePrice
            : input.sale_price !== undefined
            ? input.sale_price
            : row.salePrice;
        if (nextSale !== null && nextSale >= nextRegular) {
          throw new Error('INVALID_SALE_PRICE');
        }
        row.regularPrice = nextRegular;
        row.salePrice = nextSale;

        if (input.stockQuantity !== undefined || input.stock_quantity !== undefined) {
          row.stockQuantity = (input.stockQuantity ?? input.stock_quantity)!;
        }
        if (input.status !== undefined) row.status = input.status;
        if (input.isFeatured !== undefined || input.is_featured !== undefined) {
          row.isFeatured = (input.isFeatured ?? input.is_featured)!;
        }
        if (input.collectionTag !== undefined) row.collectionTag = input.collectionTag;
        row.updatedAt = new Date().toISOString();

        if (input.images !== undefined) {
          db.productImages = db.productImages.filter((i) => i.productId !== row.id);
          db.productImages.push(...normalizeImagesInput(input.images, row.id, row.name));
        }

        if (input.sizes !== undefined || input.colors !== undefined || input.variants !== undefined) {
          const existingVariants = db.productVariants.filter((v) => v.productId === row.id);
          const currentSizes = Array.from(new Set(existingVariants.map((v) => v.size)));
          const currentColors = Array.from(new Set(existingVariants.map((v) => v.color)));
          db.productVariants = db.productVariants.filter((v) => v.productId !== row.id);
          db.productVariants.push(
            ...normalizeVariantsInput(
              row.id,
              row.sku,
              row.stockQuantity,
              input.sizes ?? currentSizes,
              input.colors ?? currentColors,
              input.variants,
            ),
          );
        }

        return storeDb.hydrateProduct(row, db);
      });

      if (req.adminUser) {
        storeDb.logAdminActivity({
          userId: req.adminUser.id,
          userEmail: req.adminUser.email,
          action: 'product.update',
          resourceType: 'product',
          resourceId: updated.id,
          details: `Updated ${updated.name} (${updated.sku})`,
        });
      }
      sendOk(res, 'Product updated successfully', updated);
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') {
        sendErr(res, 404, 'Product not found');
        return;
      }
      if (err instanceof Error && err.message === 'DUPLICATE_SKU') {
        sendErr(res, 409, 'SKU already belongs to another product.');
        return;
      }
      if (err instanceof Error && err.message === 'CATEGORY_NOT_FOUND') {
        sendErr(res, 404, 'Referenced category was not found.');
        return;
      }
      if (err instanceof Error && err.message === 'INVALID_SALE_PRICE') {
        sendErr(res, 422, 'Sale price must be strictly lower than regular price.');
        return;
      }
      sendErr(res, 500, 'Failed to update product.');
    }
  });

  // PATCH /api/v1/products/:id/status
  app.patch(
    '/api/v1/products/:id/status',
    requireApiAccess('products:write'),
    (req: AuthedRequest, res) => {
      const parsed = productStatusPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
        return;
      }

      try {
        const updated = storeDb.transaction((db) => {
          const needle = req.params.id.toLowerCase();
          const row = db.products.find(
            (p) => p.id.toLowerCase() === needle || p.sku.toLowerCase() === needle,
          );
          if (!row) throw new Error('NOT_FOUND');
          row.status = parsed.data.status;
          row.updatedAt = new Date().toISOString();
          return storeDb.hydrateProduct(row, db);
        });

        if (req.adminUser) {
          storeDb.logAdminActivity({
            userId: req.adminUser.id,
            userEmail: req.adminUser.email,
            action: 'product.status',
            resourceType: 'product',
            resourceId: updated.id,
            details: `Set ${updated.sku} status to ${updated.status}`,
          });
        }
        sendOk(res, `Product status updated to ${updated.status}`, updated);
      } catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
          sendErr(res, 404, 'Product not found');
          return;
        }
        sendErr(res, 500, 'Failed to update product status.');
      }
    },
  );

  // DELETE /api/v1/products/:id (safe delete: archives if referenced by order items)
  app.delete('/api/v1/products/:id', requireApiAccess('products:write'), (req: AuthedRequest, res) => {
    try {
      const result = storeDb.transaction((db) => {
        const needle = req.params.id.toLowerCase();
        const row = db.products.find(
          (p) => p.id.toLowerCase() === needle || p.sku.toLowerCase() === needle,
        );
        if (!row) throw new Error('NOT_FOUND');

        const referencedInOrder = db.orderItems.some((oi) => oi.productId === row.id);
        if (referencedInOrder) {
          row.status = 'archived';
          row.updatedAt = new Date().toISOString();
          return { mode: 'archived' as const, id: row.id, sku: row.sku, name: row.name };
        }

        db.products = db.products.filter((p) => p.id !== row.id);
        db.productImages = db.productImages.filter((i) => i.productId !== row.id);
        db.productVariants = db.productVariants.filter((v) => v.productId !== row.id);
        return { mode: 'deleted' as const, id: row.id, sku: row.sku, name: row.name };
      });

      if (req.adminUser) {
        storeDb.logAdminActivity({
          userId: req.adminUser.id,
          userEmail: req.adminUser.email,
          action: result.mode === 'archived' ? 'product.archive' : 'product.delete',
          resourceType: 'product',
          resourceId: result.id,
          details: `${result.mode === 'archived' ? 'Archived' : 'Deleted'} ${result.name} (${result.sku})`,
        });
      }

      sendOk(
        res,
        result.mode === 'archived'
          ? 'Product is linked to existing orders, so it was safely archived instead of deleted.'
          : 'Product deleted permanently.',
        result,
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') {
        sendErr(res, 404, 'Product not found');
        return;
      }
      sendErr(res, 500, 'Failed to delete product.');
    }
  });

  // Categories
  app.get('/api/v1/categories', requireApiAccess('categories:read'), (_req, res) => {
    sendOk(res, 'Categories retrieved', storeDb.listCategories(true));
  });

  app.post('/api/v1/categories', requireApiAccess('categories:write'), (req: AuthedRequest, res) => {
    const parsed = categoryCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }

    try {
      const created = storeDb.transaction((db) => {
        const slug = slugify(parsed.data.slug || parsed.data.name);
        if (db.categories.some((c) => c.slug === slug)) {
          throw new Error('DUPLICATE_SLUG');
        }
        const now = new Date().toISOString();
        const cat = {
          id: `cat_${crypto.randomUUID().slice(0, 8)}`,
          name: parsed.data.name,
          slug,
          description: parsed.data.description ?? '',
          imageUrl: parsed.data.imageUrl || parsed.data.image_url || '',
          sortOrder: parsed.data.sortOrder ?? db.categories.length + 1,
          createdAt: now,
          updatedAt: now,
        };
        db.categories.push(cat);
        return cat;
      });

      if (req.adminUser) {
        storeDb.logAdminActivity({
          userId: req.adminUser.id,
          userEmail: req.adminUser.email,
          action: 'category.create',
          resourceType: 'category',
          resourceId: created.id,
          details: `Created category ${created.name}`,
        });
      }
      sendOk(res, 'Category created', created, 201);
    } catch (err) {
      if (err instanceof Error && err.message === 'DUPLICATE_SLUG') {
        sendErr(res, 409, 'A category with that slug already exists.');
        return;
      }
      sendErr(res, 500, 'Failed to create category.');
    }
  });

  app.put('/api/v1/categories/:id', requireApiAccess('categories:write'), (req: AuthedRequest, res) => {
    const parsed = categoryUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }

    try {
      const updated = storeDb.transaction((db) => {
        const cat = db.categories.find((c) => c.id === req.params.id);
        if (!cat) throw new Error('NOT_FOUND');

        if (parsed.data.slug !== undefined) {
          const nextSlug = slugify(parsed.data.slug);
          if (db.categories.some((c) => c.id !== cat.id && c.slug === nextSlug)) {
            throw new Error('DUPLICATE_SLUG');
          }
          cat.slug = nextSlug;
        }
        if (parsed.data.name !== undefined) cat.name = parsed.data.name;
        if (parsed.data.description !== undefined) cat.description = parsed.data.description;
        if (parsed.data.imageUrl !== undefined || parsed.data.image_url !== undefined) {
          cat.imageUrl = (parsed.data.imageUrl ?? parsed.data.image_url) || '';
        }
        if (parsed.data.sortOrder !== undefined) cat.sortOrder = parsed.data.sortOrder;
        cat.updatedAt = new Date().toISOString();
        return cat;
      });

      if (req.adminUser) {
        storeDb.logAdminActivity({
          userId: req.adminUser.id,
          userEmail: req.adminUser.email,
          action: 'category.update',
          resourceType: 'category',
          resourceId: updated.id,
          details: `Updated category ${updated.name}`,
        });
      }
      sendOk(res, 'Category updated', updated);
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') {
        sendErr(res, 404, 'Category not found');
        return;
      }
      if (err instanceof Error && err.message === 'DUPLICATE_SLUG') {
        sendErr(res, 409, 'Category slug already in use.');
        return;
      }
      sendErr(res, 500, 'Failed to update category.');
    }
  });

  app.delete('/api/v1/categories/:id', requireApiAccess('categories:write'), (req: AuthedRequest, res) => {
    try {
      const removed = storeDb.transaction((db) => {
        const cat = db.categories.find((c) => c.id === req.params.id);
        if (!cat) throw new Error('NOT_FOUND');
        const hasProducts = db.products.some((p) => p.categoryId === cat.id);
        if (hasProducts) throw new Error('CATEGORY_IN_USE');
        db.categories = db.categories.filter((c) => c.id !== cat.id);
        return cat;
      });

      if (req.adminUser) {
        storeDb.logAdminActivity({
          userId: req.adminUser.id,
          userEmail: req.adminUser.email,
          action: 'category.delete',
          resourceType: 'category',
          resourceId: removed.id,
          details: `Deleted category ${removed.name}`,
        });
      }
      sendOk(res, 'Category deleted', { id: removed.id });
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') {
        sendErr(res, 404, 'Category not found');
        return;
      }
      if (err instanceof Error && err.message === 'CATEGORY_IN_USE') {
        sendErr(res, 409, 'Cannot delete category while products reference it.');
        return;
      }
      sendErr(res, 500, 'Failed to delete category.');
    }
  });

  // POST /api/v1/uploads — multipart binary image upload (NO arbitrary URL fetching)
  app.post(
    '/api/v1/uploads',
    requireApiAccess('uploads:write'),
    (req, res, next) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            sendErr(res, 422, 'Image exceeds maximum allowed size of 5 MB.');
            return;
          }
          sendErr(res, 400, 'Invalid multipart upload payload.');
          return;
        }
        next();
      });
    },
    async (req: AuthedRequest, res) => {
      const file = req.file;
      if (!file) {
        sendErr(res, 400, 'No image file provided. Send multipart/form-data with field name "file".');
        return;
      }
      try {
        const stored = await storeImageBuffer(file.buffer, file.mimetype);
        if (req.adminUser) {
          storeDb.logAdminActivity({
            userId: req.adminUser.id,
            userEmail: req.adminUser.email,
            action: 'upload.create',
            resourceType: 'media',
            resourceId: stored.public_id,
            details: `Uploaded ${stored.mimeType} (${Math.round(stored.sizeBytes / 1024)} KB)`,
          });
        }
        sendOk(
          res,
          'Image uploaded successfully',
          {
            url: stored.url,
            public_id: stored.public_id,
            mime_type: stored.mimeType,
            size_bytes: stored.sizeBytes,
            provider: stored.provider,
          },
          201,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upload rejected';
        sendErr(res, 422, message);
      }
    },
  );

  // Orders
  app.get('/api/v1/orders', requireApiAccess('orders:read'), (req, res) => {
    const parsed = orderListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      sendErr(res, 400, 'Invalid query parameters', formatZodErrors(parsed.error.issues));
      return;
    }

    const result = storeDb.read((db) => {
      let rows = db.orders.map((o) => storeDb.hydrateOrder(o, db));
      if (parsed.data.status) {
        rows = rows.filter((o) => o.orderStatus === parsed.data.status);
      }
      if (parsed.data.search) {
        const q = parsed.data.search.toLowerCase();
        rows = rows.filter(
          (o) =>
            o.orderNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q) ||
            o.customerEmail.toLowerCase().includes(q) ||
            o.customerPhone.toLowerCase().includes(q),
        );
      }
      rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const total = rows.length;
      const totalPages = Math.max(1, Math.ceil(total / parsed.data.limit));
      const safePage = Math.min(parsed.data.page, totalPages);
      const offset = (safePage - 1) * parsed.data.limit;
      return {
        items: rows.slice(offset, offset + parsed.data.limit),
        total,
        page: safePage,
        limit: parsed.data.limit,
        totalPages,
      };
    });

    sendOk(res, 'Orders retrieved', result.items, 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    });
  });

  app.get('/api/v1/orders/:id', requireApiAccess('orders:read'), (req, res) => {
    const order = storeDb.findOrderByIdentifier(req.params.id);
    if (!order) {
      sendErr(res, 404, 'Order not found');
      return;
    }
    sendOk(res, 'Order retrieved', order);
  });

  app.patch(
    '/api/v1/orders/:id/status',
    requireApiAccess('orders:write'),
    (req: AuthedRequest, res) => {
      const parsed = orderStatusPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
        return;
      }

      const nextStatus = (parsed.data.orderStatus ??
        parsed.data.order_status ??
        parsed.data.status) as OrderStatus;

      try {
        const updated = storeDb.transaction((db) => {
          const needle = req.params.id.toLowerCase();
          const row = db.orders.find(
            (o) =>
              o.id.toLowerCase() === needle || o.orderNumber.toLowerCase() === needle,
          );
          if (!row) throw new Error('NOT_FOUND');

          const prevStatus = row.orderStatus;
          row.orderStatus = nextStatus;
          row.updatedAt = new Date().toISOString();

          // Restore stock when transitioning into cancelled
          if (nextStatus === 'cancelled' && prevStatus !== 'cancelled') {
            const items = db.orderItems.filter((i) => i.orderId === row.id);
            for (const item of items) {
              const prod = db.products.find((p) => p.id === item.productId);
              if (prod) {
                prod.stockQuantity += item.quantity;
                prod.updatedAt = row.updatedAt;
              }
              if (item.variantId) {
                const v = db.productVariants.find((vr) => vr.id === item.variantId);
                if (v) v.stockQuantity += item.quantity;
              }
            }
            if (row.paymentStatus === 'demo_paid') {
              row.paymentStatus = 'refunded';
            }
          }
          return storeDb.hydrateOrder(row, db);
        });

        if (req.adminUser) {
          storeDb.logAdminActivity({
            userId: req.adminUser.id,
            userEmail: req.adminUser.email,
            action: 'order.status',
            resourceType: 'order',
            resourceId: updated.orderNumber,
            details: `Changed status to ${updated.orderStatus}`,
          });
        }
        sendOk(res, `Order ${updated.orderNumber} updated to ${updated.orderStatus}`, updated);
      } catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
          sendErr(res, 404, 'Order not found');
          return;
        }
        sendErr(res, 500, 'Failed to update order status.');
      }
    },
  );

  // Dashboard Stats
  app.get('/api/v1/dashboard/stats', requireApiAccess('stats:read'), (_req, res) => {
    sendOk(res, 'Dashboard stats retrieved', storeDb.getDashboardStats());
  });

  // ---------------------------------------------------------------------------
  // ADMIN-ONLY MANAGEMENT ROUTES (/api/admin/*)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/settings', requireAdminSession, (_req, res) => {
    sendOk(res, 'Settings retrieved', storeDb.read((db) => db.storeSettings));
  });

  app.put('/api/admin/settings', requireAdminSession, (req: AuthedRequest, res) => {
    const parsed = storeSettingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }

    const updated = storeDb.transaction((db) => {
      db.storeSettings = {
        ...db.storeSettings,
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      };
      return db.storeSettings;
    });

    storeDb.logAdminActivity({
      userId: req.adminUser!.id,
      userEmail: req.adminUser!.email,
      action: 'settings.update',
      resourceType: 'settings',
      resourceId: 'default',
      details: `Updated store settings (${updated.storeName})`,
    });
    sendOk(res, 'Store settings saved.', updated);
  });

  app.get('/api/admin/tokens', requireAdminSession, (_req, res) => {
    const tokens = storeDb.read((db) =>
      db.apiTokens.map(({ tokenHash: _hash, ...safe }) => safe),
    );
    sendOk(res, 'API tokens retrieved', tokens);
  });

  app.post('/api/admin/tokens', requireAdminSession, (req: AuthedRequest, res) => {
    const parsed = tokenCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }

    const generated = generateOpaqueToken('mk_live_');
    const expiresAt =
      parsed.data.expiresInDays && parsed.data.expiresInDays > 0
        ? new Date(Date.now() + parsed.data.expiresInDays * 86_400_000).toISOString()
        : null;

    const record = storeDb.transaction((db) => {
      const tokenRow: StoredApiToken = {
        id: `tok_${crypto.randomUUID().slice(0, 8)}`,
        name: parsed.data.name,
        tokenPrefix: generated.displayPrefix,
        tokenHash: generated.hash,
        scopes: parsed.data.scopes as ApiScope[],
        expiresAt,
        revokedAt: null,
        lastUsedAt: null,
        createdBy: req.adminUser!.email,
        createdAt: new Date().toISOString(),
      };
      db.apiTokens.unshift(tokenRow);
      const { tokenHash: _hash, ...safe } = tokenRow;
      return safe;
    });

    storeDb.logAdminActivity({
      userId: req.adminUser!.id,
      userEmail: req.adminUser!.email,
      action: 'token.create',
      resourceType: 'api_token',
      resourceId: record.id,
      details: `Created token "${record.name}" (${record.scopes.join(', ')})`,
    });

    // Return plaintext token ONCE; only SHA-256 hash is persisted in DB
    sendOk(
      res,
      'API token created. Copy it now—you will not be able to view it again.',
      { token: record, plaintext: generated.plaintext },
      201,
    );
  });

  app.delete('/api/admin/tokens/:id', requireAdminSession, (req: AuthedRequest, res) => {
    try {
      const revoked = storeDb.transaction((db) => {
        const tok = db.apiTokens.find((t) => t.id === req.params.id);
        if (!tok) throw new Error('NOT_FOUND');
        tok.revokedAt = new Date().toISOString();
        return { id: tok.id, name: tok.name };
      });
      storeDb.logAdminActivity({
        userId: req.adminUser!.id,
        userEmail: req.adminUser!.email,
        action: 'token.revoke',
        resourceType: 'api_token',
        resourceId: revoked.id,
        details: `Revoked token "${revoked.name}"`,
      });
      sendOk(res, 'API token revoked.', revoked);
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') {
        sendErr(res, 404, 'API token not found');
        return;
      }
      sendErr(res, 500, 'Failed to revoke API token.');
    }
  });

  app.get('/api/admin/logs', requireAdminSession, (_req, res) => {
    const data = storeDb.read((db) => ({
      apiRequests: db.apiRequestLogs.slice(0, 80),
      adminActivity: db.adminActivityLogs.slice(0, 80),
    }));
    sendOk(res, 'Logs retrieved', data);
  });

  app.patch('/api/admin/inventory/:variantId', requireAdminSession, (req: AuthedRequest, res) => {
    const parsed = inventoryAdjustSchema.safeParse(req.body);
    if (!parsed.success) {
      sendErr(res, 422, 'Validation failed', formatZodErrors(parsed.error.issues));
      return;
    }

    try {
      const result = storeDb.transaction((db) => {
        const variant = db.productVariants.find((v) => v.id === req.params.variantId);
        if (!variant) throw new Error('NOT_FOUND');
        variant.stockQuantity = parsed.data.stockQuantity;
        const product = db.products.find((p) => p.id === variant.productId);
        if (product) {
          const allVariants = db.productVariants.filter((v) => v.productId === product.id);
          product.stockQuantity = allVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
          product.updatedAt = new Date().toISOString();
        }
        return { variant, productStock: product?.stockQuantity ?? variant.stockQuantity };
      });

      storeDb.logAdminActivity({
        userId: req.adminUser!.id,
        userEmail: req.adminUser!.email,
        action: 'inventory.adjust',
        resourceType: 'variant',
        resourceId: result.variant.id,
        details: `Set ${result.variant.sku} stock to ${result.variant.stockQuantity}`,
      });
      sendOk(res, 'Stock updated.', result);
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') {
        sendErr(res, 404, 'Variant not found');
        return;
      }
      sendErr(res, 500, 'Failed to update stock.');
    }
  });

  // Safe doc reader endpoint for /admin/docs tab (strict allowlist)
  const ALLOWED_DOCS = new Map<string, string>([
    ['api', 'docs/API_DOCUMENTATION.md'],
    ['n8n', 'docs/N8N_INTEGRATION.md'],
    ['telegram', 'docs/TELEGRAM_BOT_SETUP.md'],
    ['deployment', 'docs/DEPLOYMENT.md'],
    ['openapi', 'docs/openapi.json'],
    ['workflow', 'docs/n8n-workflow.json'],
    ['schema', 'docs/schema.sql'],
  ]);

  app.get('/api/admin/docs/:key', requireAdminSession, (req, res) => {
    const rel = ALLOWED_DOCS.get(req.params.key);
    if (!rel) {
      sendErr(res, 404, 'Document not found');
      return;
    }
    const baseDir = path.resolve(process.cwd(), 'docs');
    const resolved = path.resolve(process.cwd(), rel);
    if (!resolved.startsWith(baseDir + path.sep) || !fs.existsSync(resolved)) {
      sendErr(res, 404, 'Document file missing');
      return;
    }
    const content = fs.readFileSync(resolved, 'utf8');
    sendOk(res, 'Document loaded', { key: req.params.key, filename: path.basename(rel), content });
  });

  // 404 handler for unknown API routes
  app.all('/api/*', (_req, res) => {
    sendErr(res, 404, 'API endpoint not found');
  });

  // Global error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    sendErr(res, 500, 'An unexpected server error occurred.');
  });

  // Mount Vite middleware in dev or static dist/ in prod
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Maison Kāla server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
