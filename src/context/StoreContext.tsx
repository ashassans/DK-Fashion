import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartItem, Category, Product, StoreSettings } from '../types/store';
import { apiRequest } from '../lib/api';
import { getEffectivePrice } from '../lib/pricing';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'default' | 'success' | 'error';
}

interface StoreContextValue {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  loading: boolean;
  error: string | null;
  refreshStore: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, size: string, color: string, quantity?: number) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  toasts: ToastMessage[];
  showToast: (text: string, tone?: 'default' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_SETTINGS: StoreSettings = {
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
  updatedAt: new Date().toISOString(),
};

const CART_STORAGE_KEY = 'mk_cart_v1';
const THEME_STORAGE_KEY = 'mk_theme_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid localStorage
    }
    return [];
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage failures
    }
  }, [cart]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, tone: 'default' | 'success' | 'error' = 'default') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const refreshStore = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await apiRequest<{
      settings: StoreSettings;
      categories: Category[];
      products: Product[];
    }>('/api/store/bootstrap');

    if (res.success && res.data) {
      setSettings(res.data.settings);
      setCategories(res.data.categories);
      setProducts(res.data.products);
    } else {
      setError(res.message || 'Could not load catalog.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  const addToCart = useCallback(
    (product: Product, size: string, color: string, quantity = 1) => {
      if (product.stockQuantity <= 0) {
        showToast('This piece is currently out of stock.', 'error');
        return;
      }
      const variant = product.variants.find(
        (v) => v.size === size && v.color === color,
      );
      const maxStock = product.stockQuantity;
      const key = `${product.id}__${size}__${color}`;
      const unitPrice = getEffectivePrice(product.regularPrice, product.salePrice);
      const imageUrl = product.images[0]?.imageUrl ?? '';

      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          const nextQty = Math.min(maxStock, existing.quantity + quantity);
          return prev.map((item) =>
            item.key === key ? { ...item, quantity: nextQty, maxStock } : item,
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            variantId: variant?.id ?? null,
            slug: product.slug,
            name: product.name,
            sku: variant?.sku ?? product.sku,
            imageUrl,
            size,
            color,
            unitPrice,
            regularPrice: product.regularPrice,
            quantity: Math.min(maxStock, quantity),
            maxStock,
          },
        ];
      });
      setCartOpen(true);
      showToast(`Added ${product.name} (${size} / ${color}) to bag`, 'success');
    },
    [showToast],
  );

  const updateCartQty = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.key === key
          ? { ...item, quantity: Math.min(Math.max(1, quantity), Math.max(1, item.maxStock)) }
          : item,
      ),
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      settings,
      categories,
      products,
      loading,
      error,
      refreshStore,
      cart,
      cartCount,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      quickViewProduct,
      setQuickViewProduct,
      searchOpen,
      setSearchOpen,
      theme,
      toggleTheme,
      toasts,
      showToast,
      dismissToast,
    }),
    [
      settings,
      categories,
      products,
      loading,
      error,
      refreshStore,
      cart,
      cartCount,
      cartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      quickViewProduct,
      searchOpen,
      theme,
      toggleTheme,
      toasts,
      showToast,
      dismissToast,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
