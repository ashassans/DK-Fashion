export type ProductStatus = 'draft' | 'published' | 'archived';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'demo_bkash' | 'demo_card';
export type PaymentStatus = 'unpaid' | 'demo_paid' | 'refunded';

export type ApiScope =
  | 'products:read'
  | 'products:write'
  | 'categories:read'
  | 'categories:write'
  | 'uploads:write'
  | 'orders:read'
  | 'orders:write'
  | 'stats:read'
  | '*';

export interface ProductImage {
  id: string;
  productId: string;
  imageUrl: string;
  publicId: string;
  altText: string;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  size: string;
  color: string;
  sku: string;
  stockQuantity: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  productCount?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  sku: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  regularPrice: number;
  salePrice: number | null;
  stockQuantity: number;
  status: ProductStatus;
  isFeatured: boolean;
  collectionTag: 'new_arrival' | 'trending' | 'best_seller' | 'standard';
  createdAt: string;
  updatedAt: string;
  images: ProductImage[];
  variants: ProductVariant[];
  sizes: string[];
  colors: string[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId: string | null;
  productName: string;
  productSku: string;
  productImage: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  city: string;
  notes: string;
  promoCode: string | null;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface StoreSettings {
  id: string;
  storeName: string;
  tagline: string;
  logoText: string;
  announcementText: string;
  email: string;
  phone: string;
  address: string;
  facebookUrl: string;
  instagramUrl: string;
  whatsappUrl: string;
  currencyCode: string;
  currencySymbol: string;
  deliveryFeeDhaka: number;
  deliveryFeeOutside: number;
  freeDeliveryThreshold: number;
  updatedAt: string;
}

export interface ApiTokenRecord {
  id: string;
  name: string;
  tokenPrefix: string;
  scopes: ApiScope[];
  expiresAt: string | null;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdBy: string;
  createdAt: string;
}

export interface ApiRequestLog {
  id: string;
  tokenId: string | null;
  tokenName: string | null;
  method: string;
  path: string;
  statusCode: number;
  ip: string;
  durationMs: number;
  createdAt: string;
}

export interface AdminActivityLog {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  createdAt: string;
}

export interface DashboardStats {
  products: {
    total: number;
    published: number;
    draft: number;
    archived: number;
    lowStock: number;
  };
  categories: {
    total: number;
  };
  orders: {
    total: number;
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
  sales: {
    totalRevenue: number;
    averageOrderValue: number;
    dailySeries: Array<{ date: string; label: string; revenue: number; orders: number }>;
  };
  recentOrders: Order[];
  lowStockItems: Array<{
    id: string;
    name: string;
    sku: string;
    stockQuantity: number;
    type: 'product' | 'variant';
    variantLabel?: string;
    imageUrl?: string;
  }>;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId: string | null;
  slug: string;
  name: string;
  sku: string;
  imageUrl: string;
  size: string;
  color: string;
  unitPrice: number;
  regularPrice: number;
  quantity: number;
  maxStock: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'admin';
  createdAt: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data?: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  errors?: Array<{ field?: string; message: string }>;
}
