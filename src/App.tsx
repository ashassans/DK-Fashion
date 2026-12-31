import { StoreProvider } from './context/StoreContext';
import { useLocationPath } from './lib/router';
import { Header } from './components/storefront/Header';
import { Footer } from './components/storefront/Footer';
import { CartDrawer } from './components/storefront/CartDrawer';
import { QuickViewModal } from './components/storefront/QuickViewModal';
import { SearchModal } from './components/storefront/SearchModal';
import { ToastStack } from './components/ui/Toast';
import { HomeView } from './components/storefront/HomeView';
import { ShopView } from './components/storefront/ShopView';
import { ProductDetailView } from './components/storefront/ProductDetailView';
import { CartView } from './components/storefront/CartView';
import { CheckoutView } from './components/storefront/CheckoutView';
import { OrderConfirmationView } from './components/storefront/OrderConfirmationView';
import { AboutView, ContactView, LegalView } from './components/storefront/InfoPages';
import { AdminDashboard } from './components/admin/AdminDashboard';

function AppRouter() {
  const { pathname, search } = useLocationPath();
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  // Protected Admin Console (separate layout chrome)
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    return (
      <>
        <AdminDashboard />
        <ToastStack />
      </>
    );
  }

  let view = <HomeView />;

  if (cleanPath === '/shop') {
    view = <ShopView mode="shop" />;
  } else if (cleanPath.startsWith('/category/')) {
    const slug = decodeURIComponent(cleanPath.slice('/category/'.length));
    view = <ShopView mode="category" initialCategorySlug={slug} />;
  } else if (cleanPath === '/search') {
    const q = new URLSearchParams(search).get('q') || '';
    view = <ShopView mode="search" initialSearch={q} />;
  } else if (cleanPath.startsWith('/product/')) {
    const slug = decodeURIComponent(cleanPath.slice('/product/'.length));
    view = <ProductDetailView slug={slug} />;
  } else if (cleanPath === '/cart') {
    view = <CartView />;
  } else if (cleanPath === '/checkout') {
    view = <CheckoutView />;
  } else if (cleanPath.startsWith('/order-confirmation/')) {
    const orderNumber = decodeURIComponent(
      cleanPath.slice('/order-confirmation/'.length),
    );
    view = <OrderConfirmationView orderNumber={orderNumber} />;
  } else if (cleanPath === '/about') {
    view = <AboutView />;
  } else if (cleanPath === '/contact') {
    view = <ContactView />;
  } else if (cleanPath === '/privacy') {
    view = <LegalView type="privacy" />;
  } else if (cleanPath === '/terms') {
    view = <LegalView type="terms" />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F3] dark:bg-[#0F0F0E] text-[#141413] dark:text-[#F2F0EC]">
      <Header />
      <main className="flex-1">{view}</main>
      <Footer />
      <CartDrawer />
      <QuickViewModal />
      <SearchModal />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
