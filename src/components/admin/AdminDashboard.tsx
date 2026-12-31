import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Boxes,
  FileCode2,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Settings,
  ShoppingBag,
  Sun,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { navigate } from '../../lib/router';
import type {
  AuthUser,
  Category,
  DashboardStats,
  Order,
  Product,
} from '../../types/store';
import { AdminAuthGate } from './AdminAuthGate';
import { OverviewTab } from './tabs/OverviewTab';
import { ProductsTab } from './tabs/ProductsTab';
import { CategoriesTab } from './tabs/CategoriesTab';
import { OrdersTab } from './tabs/OrdersTab';
import { InventoryTab } from './tabs/InventoryTab';
import { SettingsTab } from './tabs/SettingsTab';
import { ApiTokensTab } from './tabs/ApiTokensTab';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'inventory'
  | 'settings'
  | 'tokens'
  | 'docs';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'tokens', label: 'API & Tokens', icon: KeyRound },
  { id: 'docs', label: 'n8n Docs', icon: FileCode2 },
];

export function AdminDashboard() {
  const { settings, theme, toggleTheme, refreshStore, showToast } = useStore();
  const [authLoading, setAuthLoading] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const checkAuth = useCallback(async () => {
    setAuthLoading(true);
    const res = await apiRequest<{
      initialized: boolean;
      authenticated: boolean;
      user: AuthUser | null;
    }>('/api/auth/status');
    if (res.success && res.data) {
      setInitialized(res.data.initialized);
      setUser(res.data.authenticated ? res.data.user : null);
    }
    setAuthLoading(false);
  }, []);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  const loadAdminData = useCallback(async () => {
    const [statsRes, prodRes, catRes, ordRes] = await Promise.all([
      apiRequest<DashboardStats>('/api/v1/dashboard/stats'),
      apiRequest<Product[]>('/api/v1/products?limit=100'),
      apiRequest<Category[]>('/api/v1/categories'),
      apiRequest<Order[]>('/api/v1/orders?limit=100'),
    ]);

    if (statsRes.success && statsRes.data) setStats(statsRes.data);
    if (prodRes.success && prodRes.data) setProducts(prodRes.data);
    if (catRes.success && catRes.data) setCategories(catRes.data);
    if (ordRes.success && ordRes.data) setOrders(ordRes.data);
  }, []);

  useEffect(() => {
    if (user) {
      void loadAdminData();
    }
  }, [user, loadAdminData]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadAdminData(), refreshStore()]);
  }, [loadAdminData, refreshStore]);

  const handleLogout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setInitialized(true);
    showToast('Signed out of admin console.');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F6F3] dark:bg-[#0F0F0E] text-sm text-[#6B645A]">
        Verifying session…
      </div>
    );
  }

  if (!user) {
    return (
      <AdminAuthGate
        initialized={initialized}
        logoText={settings.logoText}
        onAuthenticated={(authedUser) => {
          setUser(authedUser);
          setInitialized(true);
          showToast(`Welcome, ${authedUser.name}`, 'success');
        }}
      />
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="px-5 h-16 flex items-center justify-between border-b border-[#E3DFD8] dark:border-[#292825]">
          <span className="font-editorial text-lg tracking-[0.06em]">
            {settings.logoText}
          </span>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-xs uppercase tracking-[0.1em] transition-colors ${
                activeTab === id
                  ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E]'
                  : 'text-[#565149] dark:text-[#A8A29A] hover:bg-[#EFECE6] dark:hover:bg-[#1F1E1C]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.6} />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-[#E3DFD8] dark:border-[#292825] space-y-3">
        <div className="text-xs">
          <p className="font-medium truncate">{user.name}</p>
          <p className="text-[#6B645A] dark:text-[#9C968E] truncate">{user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-[11px] uppercase tracking-[0.08em] border border-[#D4CFC7] dark:border-[#34322E] hover:bg-[#EFECE6] dark:hover:bg-[#1F1E1C]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Store</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="p-2 border border-[#D4CFC7] dark:border-[#34322E] hover:text-[#B91C1C]"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const currentLabel = NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-[#F7F6F3] dark:bg-[#0F0F0E] text-[#141413] dark:text-[#F2F0EC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 bg-white dark:bg-[#141413] border-r border-[#E3DFD8] dark:border-[#292825] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/45" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[85vw] h-full bg-white dark:bg-[#141413] border-r border-[#E3DFD8] dark:border-[#292825]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 md:px-8 bg-[#F7F6F3]/95 dark:bg-[#0F0F0E]/95 backdrop-blur-md border-b border-[#E3DFD8] dark:border-[#292825] sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-1.5 -ml-1.5"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#6B645A] dark:text-[#9C968E] hidden sm:inline">Admin</span>
              <span className="text-[#6B645A] dark:text-[#9C968E] hidden sm:inline">/</span>
              <h1 className="font-editorial text-xl md:text-2xl">{currentLabel}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs uppercase tracking-[0.08em] border border-[#D4CFC7] dark:border-[#34322E]"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-[1320px] w-full">
          {activeTab === 'overview' && (
            <OverviewTab
              stats={stats}
              settings={settings}
              onNavigateTab={(t) => setActiveTab(t)}
            />
          )}
          {activeTab === 'products' && (
            <ProductsTab
              products={products}
              categories={categories}
              settings={settings}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}
          {activeTab === 'categories' && (
            <CategoriesTab
              categories={categories}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}
          {activeTab === 'orders' && (
            <OrdersTab
              orders={orders}
              settings={settings}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryTab
              products={products}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              onRefresh={refreshAll}
              showToast={showToast}
            />
          )}
          {activeTab === 'tokens' && (
            <ApiTokensTab showToast={showToast} initialSubView="tokens" />
          )}
          {activeTab === 'docs' && (
            <ApiTokensTab showToast={showToast} initialSubView="docs" />
          )}
        </main>
      </div>
    </div>
  );
}
