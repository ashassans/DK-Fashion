import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AdminActivityLog,
  ApiRequestLog,
  ApiScope,
  ApiTokenRecord,
  AuthUser,
  Category,
  DashboardStats,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductImage,
  ProductStatus,
  ProductVariant,
  StoreSettings,
} from '../../src/types/store';
import { hashPassword, hashToken, slugify } from '../lib/security';

export interface StoredUser extends AuthUser {
  passwordHash: string;
}

export interface StoredSession {
  id: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

export interface StoredApiToken extends ApiTokenRecord {
  tokenHash: string;
}

export interface StoredProductRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  sku: string;
  categoryId: string;
  regularPrice: number;
  salePrice: number | null;
  stockQuantity: number;
  status: ProductStatus;
  isFeatured: boolean;
  collectionTag: 'new_arrival' | 'trending' | 'best_seller' | 'standard';
  createdAt: string;
  updatedAt: string;
}

export interface StoredOrderRow {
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
  paymentMethod: 'cod' | 'demo_bkash' | 'demo_card';
  paymentStatus: 'unpaid' | 'demo_paid' | 'refunded';
  orderStatus: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  version: number;
  users: StoredUser[];
  sessions: StoredSession[];
  categories: Category[];
  products: StoredProductRow[];
  productImages: ProductImage[];
  productVariants: ProductVariant[];
  orders: StoredOrderRow[];
  orderItems: OrderItem[];
  storeSettings: StoreSettings;
  apiTokens: StoredApiToken[];
  apiRequestLogs: ApiRequestLog[];
  adminActivityLogs: AdminActivityLog[];
  newsletterSubscribers: Array<{ id: string; email: string; createdAt: string }>;
  contactMessages: Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    createdAt: string;
  }>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

const IMG_CAMPAIGN = '/src/assets/images/hero_campaign_main_1798719703363.jpg';
const IMG_COAT_DETAIL = '/src/assets/images/hero_detail_coat_1798719702784.jpg';
const IMG_KNIT_EDITORIAL = '/src/assets/images/hero_knit_editorial_1798719703098.jpg';
const IMG_TRENCH_STUDIO = '/src/assets/images/product_trench_studio_1798719704613.jpg';
const IMG_HOODIE_STUDIO = '/src/assets/images/product_hoodie_studio_1798719702871.jpg';
const IMG_KNIT_STUDIO = '/src/assets/images/product_knit_studio_1798719704503.jpg';

function daysAgoIso(days: number, hourOffset = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

function createSeedData(): DatabaseSchema {
  const now = new Date().toISOString();

  const categories: Category[] = [
    {
      id: 'cat_outerwear',
      name: 'Outerwear',
      slug: 'outerwear',
      description: 'Deconstructed trenches, architectural coats, and structured overshirts tailored for Dhaka winters.',
      imageUrl: IMG_COAT_DETAIL,
      sortOrder: 1,
      createdAt: daysAgoIso(18),
      updatedAt: now,
    },
    {
      id: 'cat_knitwear',
      name: 'Knitwear',
      slug: 'knitwear',
      description: 'Heavyweight ribbed crews and sculpted scarf-collar knits spun from breathable cotton-wool blends.',
      imageUrl: IMG_KNIT_STUDIO,
      sortOrder: 2,
      createdAt: daysAgoIso(18),
      updatedAt: now,
    },
    {
      id: 'cat_streetwear',
      name: 'Heavy Fleece',
      slug: 'heavy-fleece',
      description: '480gsm boxy hoodies, washed fleece sets, and modular everyday streetwear essentials.',
      imageUrl: IMG_HOODIE_STUDIO,
      sortOrder: 3,
      createdAt: daysAgoIso(16),
      updatedAt: now,
    },
    {
      id: 'cat_tailoring',
      name: 'Tailoring',
      slug: 'tailoring',
      description: 'Fluid wide-leg pleated trousers and relaxed linen blazers designed for effortless movement.',
      imageUrl: IMG_KNIT_EDITORIAL,
      sortOrder: 4,
      createdAt: daysAgoIso(16),
      updatedAt: now,
    },
  ];

  const seedProducts: Array<{
    row: StoredProductRow;
    images: Array<{ url: string; alt: string }>;
    sizes: string[];
    colors: string[];
    variantStocks?: Record<string, number>;
  }> = [
    {
      row: {
        id: 'prod_trench_01',
        name: 'Deconstructed Gabardine Trench',
        slug: 'deconstructed-gabardine-trench',
        description:
          'Cut in a generous architectural silhouette from tightly woven water-repellent cotton gabardine. Features raw-edge storm flaps, dropped raglan shoulders, a detachable cinch belt, and horn-finish buttons. Engineered for effortless layering across transitional Dhaka seasons.',
        shortDescription: 'Oversized cotton gabardine trench with raw-edge storm flaps.',
        sku: 'MK-OT-001',
        categoryId: 'cat_outerwear',
        regularPrice: 12500,
        salePrice: 9800,
        stockQuantity: 18,
        status: 'published',
        isFeatured: true,
        collectionTag: 'new_arrival',
        createdAt: daysAgoIso(2),
        updatedAt: now,
      },
      images: [
        { url: IMG_TRENCH_STUDIO, alt: 'Deconstructed Gabardine Trench front studio portrait' },
        { url: IMG_COAT_DETAIL, alt: 'Camel tailored coat fabric weave editorial detail' },
      ],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Sand', 'Camel'],
    },
    {
      row: {
        id: 'prod_hoodie_01',
        name: '480gsm Boxy Slate Hoodie',
        slug: '480gsm-boxy-slate-hoodie',
        description:
          'Our signature everyday streetwear hoodie crafted from dense 480gsm brushed organic cotton fleece. Double-lined structured hood without bulk, tonal cotton drawcords with brushed metal aglets, dropped shoulder seams, and reinforced ribbed cuffs built to hold their boxy drape.',
        shortDescription: 'Heavyweight 480gsm brushed cotton fleece in washed charcoal slate.',
        sku: 'MK-FL-002',
        categoryId: 'cat_streetwear',
        regularPrice: 4800,
        salePrice: 3950,
        stockQuantity: 28,
        status: 'published',
        isFeatured: true,
        collectionTag: 'best_seller',
        createdAt: daysAgoIso(3),
        updatedAt: now,
      },
      images: [
        { url: IMG_HOODIE_STUDIO, alt: '480gsm Boxy Slate Hoodie flat lay studio shot' },
        { url: IMG_CAMPAIGN, alt: 'Maison Kala campaign lookbook styling' },
      ],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Charcoal', 'Obsidian', 'Slate'],
    },
    {
      row: {
        id: 'prod_knit_01',
        name: 'Ribbed Bone Fisherman Crew',
        slug: 'ribbed-bone-fisherman-crew',
        description:
          'Knit in an expressive horizontal fisherman rib using an airy yet substantial cotton-merino yarn. Relaxed straight fit with wide-ribbed neckline, cuffs, and hem that softly frame wide trousers or layered shirting.',
        shortDescription: 'Tactile horizontal-rib crewneck in unbleached cream bone.',
        sku: 'MK-KN-003',
        categoryId: 'cat_knitwear',
        regularPrice: 5400,
        salePrice: null,
        stockQuantity: 15,
        status: 'published',
        isFeatured: true,
        collectionTag: 'trending',
        createdAt: daysAgoIso(4),
        updatedAt: now,
      },
      images: [
        { url: IMG_KNIT_STUDIO, alt: 'Ribbed Bone Fisherman Crew flat lay studio view' },
        { url: IMG_KNIT_EDITORIAL, alt: 'Oatmeal sculptural knitwear styled on model' },
      ],
      sizes: ['S', 'M', 'L'],
      colors: ['Bone', 'Oatmeal'],
    },
    {
      row: {
        id: 'prod_coat_02',
        name: 'Belted Camel Atelier Coat',
        slug: 'belted-camel-atelier-coat',
        description:
          'A statement wrap overcoat cut from brushed twill wool-blend cloth with crisp oversized notch lapels and a wide self-tie waist belt. Unlined inside with French-bound seams for clean fluid movement.',
        shortDescription: 'Oversized belted camel wrap coat with wide architectural lapels.',
        sku: 'MK-OT-004',
        categoryId: 'cat_outerwear',
        regularPrice: 14900,
        salePrice: 12900,
        stockQuantity: 6,
        status: 'published',
        isFeatured: true,
        collectionTag: 'trending',
        createdAt: daysAgoIso(5),
        updatedAt: now,
      },
      images: [
        { url: IMG_COAT_DETAIL, alt: 'Belted Camel Atelier Coat editorial portrait' },
        { url: IMG_TRENCH_STUDIO, alt: 'Studio full-length silhouette comparison' },
      ],
      sizes: ['S', 'M', 'L'],
      colors: ['Camel', 'Espresso'],
    },
    {
      row: {
        id: 'prod_knit_02',
        name: 'Sculpted Scarf-Collar Cable Knit',
        slug: 'sculpted-scarf-collar-cable-knit',
        description:
          'Heavyweight cable-knit sweater integrated with a detachable ribbed wrap scarf collar. Designed to shift effortlessly between clean studio styling and full cold-weather structure.',
        shortDescription: 'Chunky oatmeal cable knit with integrated wrap scarf collar.',
        sku: 'MK-KN-005',
        categoryId: 'cat_knitwear',
        regularPrice: 6800,
        salePrice: 5900,
        stockQuantity: 4,
        status: 'published',
        isFeatured: false,
        collectionTag: 'new_arrival',
        createdAt: daysAgoIso(6),
        updatedAt: now,
      },
      images: [
        { url: IMG_KNIT_EDITORIAL, alt: 'Sculpted Scarf-Collar Cable Knit full editorial view' },
        { url: IMG_KNIT_STUDIO, alt: 'Knit texture studio reference' },
      ],
      sizes: ['S', 'M', 'L'],
      colors: ['Oatmeal', 'Stone'],
    },
    {
      row: {
        id: 'prod_trouser_01',
        name: 'Double-Pleat Stone Tailored Trouser',
        slug: 'double-pleat-stone-tailored-trouser',
        description:
          'Wide-leg tailored trousers anchored by deep forward double pleats, an extended tab waistband, and subtle cuffed hems. Woven from crisp mid-weight suiting fabric that drapes cleanly over boots or minimal sneakers.',
        shortDescription: 'Fluid double-pleat wide-leg trousers in warm stone suiting.',
        sku: 'MK-TL-006',
        categoryId: 'cat_tailoring',
        regularPrice: 4600,
        salePrice: null,
        stockQuantity: 22,
        status: 'published',
        isFeatured: false,
        collectionTag: 'best_seller',
        createdAt: daysAgoIso(7),
        updatedAt: now,
      },
      images: [
        { url: IMG_KNIT_EDITORIAL, alt: 'Double-Pleat Stone Tailored Trouser lookbook' },
        { url: IMG_CAMPAIGN, alt: 'Editorial ensemble wide trousers' },
      ],
      sizes: ['28', '30', '32', '34'],
      colors: ['Stone', 'Espresso', 'Charcoal'],
    },
    {
      row: {
        id: 'prod_blazer_01',
        name: 'Modular Raw-Linen Oversized Blazer',
        slug: 'modular-raw-linen-oversized-blazer',
        description:
          'Unstructured single-breasted blazer tailored in heavyweight slub linen. Relaxed shoulders, generous welt pockets, and breathable half-lining engineered for humid coastal and urban climates.',
        shortDescription: 'Breathable heavyweight slub linen blazer with relaxed shoulders.',
        sku: 'MK-TL-007',
        categoryId: 'cat_tailoring',
        regularPrice: 8900,
        salePrice: 7450,
        stockQuantity: 3,
        status: 'published',
        isFeatured: true,
        collectionTag: 'new_arrival',
        createdAt: daysAgoIso(1),
        updatedAt: now,
      },
      images: [
        { url: IMG_CAMPAIGN, alt: 'Modular Raw-Linen Oversized Blazer campaign shot' },
        { url: IMG_COAT_DETAIL, alt: 'Tailored lapel detail' },
      ],
      sizes: ['S', 'M', 'L', 'XL'],
      colors: ['Olive', 'Bone', 'Charcoal'],
    },
    {
      row: {
        id: 'prod_hoodie_02',
        name: 'Studio Essential Pullover — Draft',
        slug: 'studio-essential-pullover-draft',
        description:
          'Upcoming capsule release featuring garment-dyed French terry fleece with subtle tonal seam piping. Pending final studio photography prior to storefront launch.',
        shortDescription: 'Upcoming garment-dyed French terry capsule pullover.',
        sku: 'MK-FL-008',
        categoryId: 'cat_streetwear',
        regularPrice: 4200,
        salePrice: null,
        stockQuantity: 12,
        status: 'draft',
        isFeatured: false,
        collectionTag: 'standard',
        createdAt: daysAgoIso(1),
        updatedAt: now,
      },
      images: [
        { url: IMG_HOODIE_STUDIO, alt: 'Studio Essential Pullover sample photo' },
      ],
      sizes: ['M', 'L', 'XL'],
      colors: ['Slate', 'Black'],
    },
  ];

  const products: StoredProductRow[] = [];
  const productImages: ProductImage[] = [];
  const productVariants: ProductVariant[] = [];

  for (const item of seedProducts) {
    products.push(item.row);
    item.images.forEach((img, idx) => {
      productImages.push({
        id: `img_${item.row.id}_${idx + 1}`,
        productId: item.row.id,
        imageUrl: img.url,
        publicId: `seed_${item.row.id}_${idx + 1}`,
        altText: img.alt,
        sortOrder: idx,
      });
    });

    const totalCombos = item.sizes.length * item.colors.length;
    const basePerVariant = Math.floor(item.row.stockQuantity / Math.max(1, totalCombos));
    let remainder = item.row.stockQuantity % Math.max(1, totalCombos);

    item.sizes.forEach((size) => {
      item.colors.forEach((color) => {
        const qty = basePerVariant + (remainder > 0 ? 1 : 0);
        if (remainder > 0) remainder -= 1;
        productVariants.push({
          id: `var_${item.row.id}_${slugify(size)}_${slugify(color)}`,
          productId: item.row.id,
          size,
          color,
          sku: `${item.row.sku}-${size.toUpperCase()}-${color.slice(0, 3).toUpperCase()}`,
          stockQuantity: qty,
        });
      });
    });
  }

  const orders: StoredOrderRow[] = [
    {
      id: 'ord_seed_1',
      orderNumber: 'MK-2026-1041',
      customerName: 'Farhana Rahman',
      customerPhone: '+8801711223344',
      customerEmail: 'farhana.r@example.com',
      shippingAddress: 'House 24, Road 11, Banani, Dhaka 1213',
      city: 'Dhaka',
      notes: 'Call before delivery.',
      promoCode: 'WELCOME10',
      subtotal: 9800,
      discount: 980,
      deliveryFee: 0,
      total: 8820,
      paymentMethod: 'demo_bkash',
      paymentStatus: 'demo_paid',
      orderStatus: 'delivered',
      createdAt: daysAgoIso(5, 14),
      updatedAt: daysAgoIso(4, 18),
    },
    {
      id: 'ord_seed_2',
      orderNumber: 'MK-2026-1042',
      customerName: 'Tanvir Ahmed',
      customerPhone: '+8801819556677',
      customerEmail: 'tanvir.ahmed@example.com',
      shippingAddress: 'Flat 4B, Road 27, Dhanmondi, Dhaka 1209',
      city: 'Dhaka',
      notes: '',
      promoCode: null,
      subtotal: 7900,
      discount: 0,
      deliveryFee: 0,
      total: 7900,
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      orderStatus: 'shipped',
      createdAt: daysAgoIso(3, 11),
      updatedAt: daysAgoIso(2, 16),
    },
    {
      id: 'ord_seed_3',
      orderNumber: 'MK-2026-1043',
      customerName: 'Nadia Karim',
      customerPhone: '+8801912334455',
      customerEmail: 'nadia.k@example.com',
      shippingAddress: '18 Nasirabad Housing Society, Chattogram 4209',
      city: 'Chattogram',
      notes: 'Gift wrap requested.',
      promoCode: 'DHAKA500',
      subtotal: 5400,
      discount: 500,
      deliveryFee: 150,
      total: 5050,
      paymentMethod: 'demo_card',
      paymentStatus: 'demo_paid',
      orderStatus: 'processing',
      createdAt: daysAgoIso(2, 15),
      updatedAt: daysAgoIso(1, 10),
    },
    {
      id: 'ord_seed_4',
      orderNumber: 'MK-2026-1044',
      customerName: 'Rafiqul Islam',
      customerPhone: '+8801755889900',
      customerEmail: 'rafiq.islam@example.com',
      shippingAddress: 'Sector 7, Road 19, Uttara, Dhaka 1230',
      city: 'Dhaka',
      notes: '',
      promoCode: null,
      subtotal: 12900,
      discount: 0,
      deliveryFee: 0,
      total: 12900,
      paymentMethod: 'cod',
      paymentStatus: 'unpaid',
      orderStatus: 'pending',
      createdAt: daysAgoIso(1, 13),
      updatedAt: daysAgoIso(1, 13),
    },
    {
      id: 'ord_seed_5',
      orderNumber: 'MK-2026-1045',
      customerName: 'Samira Chowdhury',
      customerPhone: '+8801611447788',
      customerEmail: 'samira.c@example.com',
      shippingAddress: 'Road 62, Gulshan 2, Dhaka 1212',
      city: 'Dhaka',
      notes: 'Evening delivery preferred.',
      promoCode: null,
      subtotal: 3950,
      discount: 0,
      deliveryFee: 80,
      total: 4030,
      paymentMethod: 'demo_bkash',
      paymentStatus: 'demo_paid',
      orderStatus: 'pending',
      createdAt: daysAgoIso(0, 9),
      updatedAt: daysAgoIso(0, 9),
    },
  ];

  const orderItems: OrderItem[] = [
    {
      id: 'oi_1',
      orderId: 'ord_seed_1',
      productId: 'prod_trench_01',
      variantId: null,
      productName: 'Deconstructed Gabardine Trench',
      productSku: 'MK-OT-001',
      productImage: IMG_TRENCH_STUDIO,
      size: 'M',
      color: 'Sand',
      unitPrice: 9800,
      quantity: 1,
      lineTotal: 9800,
    },
    {
      id: 'oi_2',
      orderId: 'ord_seed_2',
      productId: 'prod_hoodie_01',
      variantId: null,
      productName: '480gsm Boxy Slate Hoodie',
      productSku: 'MK-FL-002',
      productImage: IMG_HOODIE_STUDIO,
      size: 'L',
      color: 'Charcoal',
      unitPrice: 3950,
      quantity: 2,
      lineTotal: 7900,
    },
    {
      id: 'oi_3',
      orderId: 'ord_seed_3',
      productId: 'prod_knit_01',
      variantId: null,
      productName: 'Ribbed Bone Fisherman Crew',
      productSku: 'MK-KN-003',
      productImage: IMG_KNIT_STUDIO,
      size: 'S',
      color: 'Bone',
      unitPrice: 5400,
      quantity: 1,
      lineTotal: 5400,
    },
    {
      id: 'oi_4',
      orderId: 'ord_seed_4',
      productId: 'prod_coat_02',
      variantId: null,
      productName: 'Belted Camel Atelier Coat',
      productSku: 'MK-OT-004',
      productImage: IMG_COAT_DETAIL,
      size: 'M',
      color: 'Camel',
      unitPrice: 12900,
      quantity: 1,
      lineTotal: 12900,
    },
    {
      id: 'oi_5',
      orderId: 'ord_seed_5',
      productId: 'prod_hoodie_01',
      variantId: null,
      productName: '480gsm Boxy Slate Hoodie',
      productSku: 'MK-FL-002',
      productImage: IMG_HOODIE_STUDIO,
      size: 'M',
      color: 'Slate',
      unitPrice: 3950,
      quantity: 1,
      lineTotal: 3950,
    },
  ];

  const storeSettings: StoreSettings = {
    id: 'default',
    storeName: 'Maison Kāla',
    tagline: 'Architectural Streetwear & Modular Tailoring',
    logoText: 'MAISON KĀLA',
    announcementText: 'Complimentary Dhaka delivery on orders over ৳5,000 · Demo storefront (no real charges)',
    email: 'hello@maisonkala.demo',
    phone: '+880 1700-000000',
    address: 'Banani Road 11, Dhaka 1213, Bangladesh',
    facebookUrl: 'https://www.facebook.com/profile.php?id=61586248266945',
    instagramUrl: 'https://www.instagram.com/',
    whatsappUrl: 'https://wa.me/8801700000000',
    currencyCode: 'BDT',
    currencySymbol: '৳',
    deliveryFeeDhaka: 80,
    deliveryFeeOutside: 150,
    freeDeliveryThreshold: 5000,
    updatedAt: now,
  };

  return {
    version: 1,
    users: [],
    sessions: [],
    categories,
    products,
    productImages,
    productVariants,
    orders,
    orderItems,
    storeSettings,
    apiTokens: [],
    apiRequestLogs: [],
    adminActivityLogs: [],
    newsletterSubscribers: [],
    contactMessages: [],
  };
}

class StoreDatabase {
  private state: DatabaseSchema;

  constructor() {
    this.state = this.load();
    this.applyEnvBootstraps();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseSchema;
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.products)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to read data/store.json, re-seeding:', err);
    }
    const seeded = createSeedData();
    this.persist(seeded);
    return seeded;
  }

  private persist(nextState: DatabaseSchema = this.state): void {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(nextState, null, 2), 'utf8');
    fs.renameSync(tmpPath, DATA_FILE);
  }

  /**
   * Executes a mutation inside a rollback-safe snapshot transaction.
   * Writes atomically to disk on commit; restores prior snapshot on error.
   */
  public transaction<T>(fn: (db: DatabaseSchema) => T): T {
    const snapshot = structuredClone(this.state);
    try {
      const result = fn(this.state);
      this.persist(this.state);
      return result;
    } catch (error) {
      this.state = snapshot;
      throw error;
    }
  }

  public read<T>(fn: (db: Readonly<DatabaseSchema>) => T): T {
    return fn(this.state);
  }

  private applyEnvBootstraps(): void {
    let dirty = false;
    const adminEmail = process.env['ADMIN_EMAIL']?.trim().toLowerCase();
    const adminPassword = process.env['ADMIN_PASSWORD'];

    if (adminEmail && adminPassword && adminPassword.length >= 8) {
      const existing = this.state.users.find((u) => u.email.toLowerCase() === adminEmail);
      if (!existing) {
        this.state.users.push({
          id: `usr_${crypto.randomUUID().slice(0, 8)}`,
          name: 'Store Administrator',
          email: adminEmail,
          role: 'admin',
          passwordHash: hashPassword(adminPassword),
          createdAt: new Date().toISOString(),
        });
        dirty = true;
      }
    }

    const n8nTokenHash = process.env['N8N_API_TOKEN_HASH']?.trim().toLowerCase();
    if (n8nTokenHash && /^[a-f0-9]{64}$/.test(n8nTokenHash)) {
      const exists = this.state.apiTokens.find((t) => t.tokenHash === n8nTokenHash);
      if (!exists) {
        this.state.apiTokens.push({
          id: `tok_env_n8n`,
          name: 'n8n Automation (Env Seed)',
          tokenPrefix: 'env_hash_seeded',
          tokenHash: n8nTokenHash,
          scopes: ['*'],
          expiresAt: null,
          revokedAt: null,
          lastUsedAt: null,
          createdBy: 'env',
          createdAt: new Date().toISOString(),
        });
        dirty = true;
      }
    }

    if (dirty) {
      this.persist(this.state);
    }
  }

  public hasAdmin(): boolean {
    return this.state.users.length > 0;
  }

  public isEnvAdminConfigured(): boolean {
    return Boolean(
      process.env['ADMIN_EMAIL']?.trim() &&
        process.env['ADMIN_PASSWORD'] &&
        process.env['ADMIN_PASSWORD'].length >= 8,
    );
  }

  public hydrateProduct(row: StoredProductRow, db: Readonly<DatabaseSchema> = this.state): Product {
    const category = db.categories.find((c) => c.id === row.categoryId);
    const images = db.productImages
      .filter((img) => img.productId === row.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const variants = db.productVariants.filter((v) => v.productId === row.id);
    const sizes = Array.from(new Set(variants.map((v) => v.size)));
    const colors = Array.from(new Set(variants.map((v) => v.color)));

    return {
      ...row,
      categoryName: category?.name ?? 'Uncategorized',
      categorySlug: category?.slug ?? 'uncategorized',
      images,
      variants,
      sizes: sizes.length > 0 ? sizes : ['One Size'],
      colors: colors.length > 0 ? colors : ['Standard'],
    };
  }

  public hydrateOrder(row: StoredOrderRow, db: Readonly<DatabaseSchema> = this.state): Order {
    const items = db.orderItems.filter((oi) => oi.orderId === row.id);
    return { ...row, items };
  }

  public listCategories(includeCounts = true): Category[] {
    return this.read((db) =>
      [...db.categories]
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
        .map((c) => ({
          ...c,
          productCount: includeCounts
            ? db.products.filter((p) => p.categoryId === c.id && p.status !== 'archived').length
            : undefined,
        })),
    );
  }

  public listProducts(options: {
    page: number;
    limit: number;
    search?: string;
    category?: string;
    status?: ProductStatus;
    sku?: string;
    featured?: boolean;
    collection?: 'new_arrival' | 'trending' | 'best_seller' | 'standard';
    size?: string;
    color?: string;
    sort: 'newest' | 'price_asc' | 'price_desc' | 'name_asc' | 'stock_asc';
    publicOnly?: boolean;
  }): { items: Product[]; total: number; page: number; limit: number; totalPages: number } {
    return this.read((db) => {
      let rows = db.products.map((r) => this.hydrateProduct(r, db));

      if (options.publicOnly) {
        rows = rows.filter((p) => p.status === 'published');
      } else if (options.status) {
        rows = rows.filter((p) => p.status === options.status);
      }

      if (options.category) {
        const needle = options.category.trim().toLowerCase();
        rows = rows.filter(
          (p) =>
            p.categoryId.toLowerCase() === needle ||
            (p.categorySlug ?? '').toLowerCase() === needle ||
            (p.categoryName ?? '').toLowerCase() === needle,
        );
      }

      if (options.sku) {
        const skuNeedle = options.sku.trim().toLowerCase();
        rows = rows.filter((p) => p.sku.toLowerCase().includes(skuNeedle));
      }

      if (options.featured !== undefined) {
        rows = rows.filter((p) => p.isFeatured === options.featured);
      }

      if (options.collection) {
        rows = rows.filter((p) => p.collectionTag === options.collection);
      }

      if (options.size) {
        const sz = options.size.trim().toLowerCase();
        rows = rows.filter((p) => p.sizes.some((s) => s.toLowerCase() === sz));
      }

      if (options.color) {
        const col = options.color.trim().toLowerCase();
        rows = rows.filter((p) => p.colors.some((c) => c.toLowerCase() === col));
      }

      if (options.search) {
        const q = options.search.trim().toLowerCase();
        rows = rows.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.shortDescription.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            (p.categoryName ?? '').toLowerCase().includes(q),
        );
      }

      switch (options.sort) {
        case 'price_asc':
          rows.sort((a, b) => (a.salePrice ?? a.regularPrice) - (b.salePrice ?? b.regularPrice));
          break;
        case 'price_desc':
          rows.sort((a, b) => (b.salePrice ?? b.regularPrice) - (a.salePrice ?? a.regularPrice));
          break;
        case 'name_asc':
          rows.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'stock_asc':
          rows.sort((a, b) => a.stockQuantity - b.stockQuantity);
          break;
        default:
          rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }

      const total = rows.length;
      const totalPages = Math.max(1, Math.ceil(total / options.limit));
      const safePage = Math.min(options.page, totalPages);
      const offset = (safePage - 1) * options.limit;
      const items = rows.slice(offset, offset + options.limit);

      return { items, total, page: safePage, limit: options.limit, totalPages };
    });
  }

  public findProductByIdentifier(identifier: string): Product | null {
    const needle = identifier.trim().toLowerCase();
    return this.read((db) => {
      const row = db.products.find(
        (p) =>
          p.id.toLowerCase() === needle ||
          p.slug.toLowerCase() === needle ||
          p.sku.toLowerCase() === needle,
      );
      return row ? this.hydrateProduct(row, db) : null;
    });
  }

  public findOrderByIdentifier(identifier: string): Order | null {
    const needle = identifier.trim().toLowerCase();
    return this.read((db) => {
      const row = db.orders.find(
        (o) =>
          o.id.toLowerCase() === needle || o.orderNumber.toLowerCase() === needle,
      );
      return row ? this.hydrateOrder(row, db) : null;
    });
  }

  public getDashboardStats(): DashboardStats {
    return this.read((db) => {
      const productsTotal = db.products.length;
      const published = db.products.filter((p) => p.status === 'published').length;
      const draft = db.products.filter((p) => p.status === 'draft').length;
      const archived = db.products.filter((p) => p.status === 'archived').length;
      const lowStockProducts = db.products.filter(
        (p) => p.status !== 'archived' && p.stockQuantity <= 5,
      );

      const orderCounts = {
        total: db.orders.length,
        pending: db.orders.filter((o) => o.orderStatus === 'pending').length,
        confirmed: db.orders.filter((o) => o.orderStatus === 'confirmed').length,
        processing: db.orders.filter((o) => o.orderStatus === 'processing').length,
        shipped: db.orders.filter((o) => o.orderStatus === 'shipped').length,
        delivered: db.orders.filter((o) => o.orderStatus === 'delivered').length,
        cancelled: db.orders.filter((o) => o.orderStatus === 'cancelled').length,
      };

      const activeOrders = db.orders.filter((o) => o.orderStatus !== 'cancelled');
      const totalRevenue = activeOrders.reduce((acc, o) => acc + o.total, 0);
      const averageOrderValue =
        activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;

      const dailySeries: DashboardStats['sales']['dailySeries'] = [];
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const dayOrders = activeOrders.filter((o) => o.createdAt.slice(0, 10) === key);
        dailySeries.push({
          date: key,
          label,
          revenue: dayOrders.reduce((sum, o) => sum + o.total, 0),
          orders: dayOrders.length,
        });
      }

      const recentOrders = [...db.orders]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6)
        .map((o) => this.hydrateOrder(o, db));

      const lowStockItems: DashboardStats['lowStockItems'] = lowStockProducts
        .sort((a, b) => a.stockQuantity - b.stockQuantity)
        .slice(0, 8)
        .map((p) => {
          const img = db.productImages
            .filter((i) => i.productId === p.id)
            .sort((a, b) => a.sortOrder - b.sortOrder)[0];
          return {
            id: p.id,
            name: p.name,
            sku: p.sku,
            stockQuantity: p.stockQuantity,
            type: 'product' as const,
            imageUrl: img?.imageUrl,
          };
        });

      return {
        products: {
          total: productsTotal,
          published,
          draft,
          archived,
          lowStock: lowStockProducts.length,
        },
        categories: {
          total: db.categories.length,
        },
        orders: orderCounts,
        sales: {
          totalRevenue,
          averageOrderValue,
          dailySeries,
        },
        recentOrders,
        lowStockItems,
      };
    });
  }

  public logApiRequest(entry: Omit<ApiRequestLog, 'id' | 'createdAt'>): void {
    try {
      this.state.apiRequestLogs.unshift({
        ...entry,
        id: `log_${crypto.randomUUID().slice(0, 10)}`,
        createdAt: new Date().toISOString(),
      });
      if (this.state.apiRequestLogs.length > 250) {
        this.state.apiRequestLogs = this.state.apiRequestLogs.slice(0, 250);
      }
      this.persist(this.state);
    } catch {
      // Never break API response due to logging failure
    }
  }

  public logAdminActivity(entry: Omit<AdminActivityLog, 'id' | 'createdAt'>): void {
    try {
      this.state.adminActivityLogs.unshift({
        ...entry,
        id: `act_${crypto.randomUUID().slice(0, 10)}`,
        createdAt: new Date().toISOString(),
      });
      if (this.state.adminActivityLogs.length > 250) {
        this.state.adminActivityLogs = this.state.adminActivityLogs.slice(0, 250);
      }
      this.persist(this.state);
    } catch {
      // Never crash caller on audit write error
    }
  }

  public verifyBearerToken(rawToken: string): StoredApiToken | null {
    const hash = hashToken(rawToken);
    const found = this.state.apiTokens.find(
      (t) => t.tokenHash === hash && !t.revokedAt,
    );
    if (!found) return null;
    if (found.expiresAt && new Date(found.expiresAt).getTime() <= Date.now()) {
      return null;
    }
    found.lastUsedAt = new Date().toISOString();
    this.persist(this.state);
    return found;
  }

  public tokenHasScope(token: StoredApiToken, required: ApiScope): boolean {
    if (token.scopes.includes('*')) return true;
    return token.scopes.includes(required);
  }
}

export const storeDb = new StoreDatabase();
