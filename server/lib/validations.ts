import { z } from 'zod';
import { isSafeMediaUrl } from './security';

const safeUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .max(1000, 'URL is too long')
  .refine(isSafeMediaUrl, 'URL must be a safe http(s) or relative path');

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === '' || isSafeMediaUrl(v), 'Invalid URL scheme');

export const productStatusSchema = z.enum(['draft', 'published', 'archived']);
export const collectionTagSchema = z.enum([
  'new_arrival',
  'trending',
  'best_seller',
  'standard',
]);

export const productImageInputSchema = z.object({
  url: safeUrlSchema.optional(),
  imageUrl: safeUrlSchema.optional(),
  publicId: z.string().trim().max(200).optional(),
  public_id: z.string().trim().max(200).optional(),
  altText: z.string().trim().max(200).optional(),
  alt_text: z.string().trim().max(200).optional(),
  sortOrder: z.number().int().min(0).max(99).optional(),
}).refine((img) => Boolean(img.url || img.imageUrl), {
  message: 'Each image must include url or imageUrl',
});

export const productVariantInputSchema = z.object({
  size: z.string().trim().min(1).max(24),
  color: z.string().trim().min(1).max(40),
  sku: z.string().trim().min(2).max(64).optional(),
  stockQuantity: z.number().int().min(0).max(100000).optional(),
  stock_quantity: z.number().int().min(0).max(100000).optional(),
});

export const productCreateSchema = z
  .object({
    name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(140),
    slug: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().min(5, 'Description must be at least 5 characters').max(5000),
    shortDescription: z.string().trim().max(300).optional(),
    short_description: z.string().trim().max(300).optional(),
    sku: z
      .string()
      .trim()
      .min(2, 'SKU must be at least 2 characters')
      .max(64)
      .regex(/^[A-Za-z0-9._-]+$/, 'SKU may only contain letters, numbers, dots, underscores, and hyphens'),
    categoryId: z.string().trim().min(1).optional(),
    category_id: z.string().trim().min(1).optional(),
    categoryName: z.string().trim().min(1).max(80).optional(),
    regularPrice: z.number().positive('Regular price must be greater than 0').max(10000000).optional(),
    regular_price: z.number().positive('Regular price must be greater than 0').max(10000000).optional(),
    salePrice: z.number().positive().max(10000000).nullable().optional(),
    sale_price: z.number().positive().max(10000000).nullable().optional(),
    stockQuantity: z.number().int().min(0).max(100000).optional(),
    stock_quantity: z.number().int().min(0).max(100000).optional(),
    status: productStatusSchema.default('draft'),
    isFeatured: z.boolean().optional(),
    is_featured: z.boolean().optional(),
    collectionTag: collectionTagSchema.optional(),
    sizes: z.array(z.string().trim().min(1).max(24)).max(20).optional(),
    colors: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    images: z
      .union([z.array(productImageInputSchema), z.array(safeUrlSchema)])
      .optional(),
    variants: z.array(productVariantInputSchema).max(100).optional(),
  })
  .superRefine((data, ctx) => {
    const reg = data.regularPrice ?? data.regular_price;
    const sale = data.salePrice !== undefined ? data.salePrice : data.sale_price;
    if (reg === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['regular_price'],
        message: 'regular_price (or regularPrice) is required',
      });
    }
    if (reg !== undefined && sale !== null && sale !== undefined && sale >= reg) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sale_price'],
        message: 'Sale price must be strictly lower than regular price',
      });
    }
    if (!data.categoryId && !data.category_id && !data.categoryName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['category_id'],
        message: 'category_id (or categoryName) is required',
      });
    }
  });

export const productUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(140).optional(),
    slug: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().min(5).max(5000).optional(),
    shortDescription: z.string().trim().max(300).optional(),
    short_description: z.string().trim().max(300).optional(),
    sku: z
      .string()
      .trim()
      .min(2)
      .max(64)
      .regex(/^[A-Za-z0-9._-]+$/)
      .optional(),
    categoryId: z.string().trim().min(1).optional(),
    category_id: z.string().trim().min(1).optional(),
    regularPrice: z.number().positive().max(10000000).optional(),
    regular_price: z.number().positive().max(10000000).optional(),
    salePrice: z.number().positive().max(10000000).nullable().optional(),
    sale_price: z.number().positive().max(10000000).nullable().optional(),
    stockQuantity: z.number().int().min(0).max(100000).optional(),
    stock_quantity: z.number().int().min(0).max(100000).optional(),
    status: productStatusSchema.optional(),
    isFeatured: z.boolean().optional(),
    is_featured: z.boolean().optional(),
    collectionTag: collectionTagSchema.optional(),
    sizes: z.array(z.string().trim().min(1).max(24)).max(20).optional(),
    colors: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    images: z
      .union([z.array(productImageInputSchema), z.array(safeUrlSchema)])
      .optional(),
    variants: z.array(productVariantInputSchema).max(100).optional(),
  });

export const productStatusPatchSchema = z.object({
  status: productStatusSchema,
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  slug: z.string().trim().min(2).max(90).optional(),
  description: z.string().trim().max(500).default(''),
  imageUrl: optionalSafeUrlSchema.optional(),
  image_url: optionalSafeUrlSchema.optional(),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const orderStatusSchema = z.enum([
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
]);

export const orderStatusPatchSchema = z.object({
  orderStatus: orderStatusSchema.optional(),
  order_status: orderStatusSchema.optional(),
  status: orderStatusSchema.optional(),
}).refine((v) => Boolean(v.orderStatus || v.order_status || v.status), {
  message: 'status (or order_status) is required',
});

export const storeOrderCreateSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(100),
  customerPhone: z
    .string()
    .trim()
    .min(8, 'Valid phone number is required')
    .max(24)
    .regex(/^[+0-9()\-\s]+$/, 'Invalid phone number format'),
  customerEmail: z.string().trim().email('Valid email address is required').max(150),
  shippingAddress: z.string().trim().min(8, 'Complete shipping address is required').max(500),
  city: z.string().trim().min(2, 'City is required').max(60),
  notes: z.string().trim().max(500).default(''),
  promoCode: z.string().trim().max(32).default(''),
  paymentMethod: z.enum(['cod', 'demo_bkash', 'demo_card']).default('cod'),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        variantId: z.string().trim().nullable().optional(),
        size: z.string().trim().min(1).max(24),
        color: z.string().trim().min(1).max(40),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1, 'Cart cannot be empty')
    .max(50),
});

export const storeSettingsUpdateSchema = z.object({
  storeName: z.string().trim().min(2).max(100).optional(),
  tagline: z.string().trim().max(160).optional(),
  logoText: z.string().trim().min(2).max(60).optional(),
  announcementText: z.string().trim().max(220).optional(),
  email: z.string().trim().email().max(150).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(300).optional(),
  facebookUrl: optionalSafeUrlSchema.optional(),
  instagramUrl: optionalSafeUrlSchema.optional(),
  whatsappUrl: optionalSafeUrlSchema.optional(),
  currencyCode: z.string().trim().min(3).max(6).optional(),
  currencySymbol: z.string().trim().min(1).max(5).optional(),
  deliveryFeeDhaka: z.number().int().min(0).max(5000).optional(),
  deliveryFeeOutside: z.number().int().min(0).max(5000).optional(),
  freeDeliveryThreshold: z.number().int().min(0).max(500000).optional(),
});

export const adminSetupSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  email: z.string().trim().email('Valid email required').max(150),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid email required').max(150),
  password: z.string().min(1, 'Password is required').max(128),
});

export const tokenCreateSchema = z.object({
  name: z.string().trim().min(2, 'Token label is required').max(80),
  scopes: z
    .array(
      z.enum([
        'products:read',
        'products:write',
        'categories:read',
        'categories:write',
        'uploads:write',
        'orders:read',
        'orders:write',
        'stats:read',
        '*',
      ]),
    )
    .min(1, 'Select at least one scope'),
  expiresInDays: z.number().int().min(1).max(365).nullable().optional(),
});

export const inventoryAdjustSchema = z.object({
  stockQuantity: z.number().int().min(0).max(100000),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(150),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email required').max(150),
  subject: z.string().trim().min(2, 'Subject is required').max(140),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
});

export const productListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  status: productStatusSchema.optional(),
  sku: z.string().trim().max(64).optional(),
  featured: z.enum(['true', 'false']).optional(),
  collection: collectionTagSchema.optional(),
  size: z.string().trim().max(24).optional(),
  color: z.string().trim().max(40).optional(),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'name_asc', 'stock_asc'])
    .default('newest'),
});

export const orderListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: orderStatusSchema.optional(),
  search: z.string().trim().max(120).optional(),
});

export function formatZodErrors(issues: z.ZodIssue[]): Array<{ field: string; message: string }> {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}
