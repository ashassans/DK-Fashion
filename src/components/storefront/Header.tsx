import { useState } from 'react';
import { Menu, Moon, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { navigate } from '../../lib/router';

export function Header() {
  const {
    settings,
    cartCount,
    setCartOpen,
    setSearchOpen,
    theme,
    toggleTheme,
  } = useStore();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Shop', href: '/shop' },
    { label: 'Outerwear', href: '/category/outerwear' },
    { label: 'Knitwear', href: '/category/knitwear' },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
  ];

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(href);
  };

  return (
    <div className="sticky top-0 z-40">
      {!bannerDismissed && settings.announcementText && (
        <div className="bg-[#141413] text-[#F7F6F3] dark:bg-[#232220] dark:text-[#F2F0EC] border-b border-transparent dark:border-[#34322E]">
          <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-8 flex items-center justify-between gap-4 text-[11px] tracking-[0.04em]">
            <div className="hidden sm:block w-5 shrink-0" aria-hidden="true" />
            <p className="truncate text-center flex-1">{settings.announcementText}</p>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="opacity-70 hover:opacity-100 transition-opacity shrink-0 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <header className="bg-[#F7F6F3]/95 dark:bg-[#0F0F0E]/95 backdrop-blur-md border-b border-[#E3DFD8] dark:border-[#292825]">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Mobile menu button */}
          <div className="flex items-center md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="p-2 -ml-2 text-[#141413] dark:text-[#F2F0EC]"
            >
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>

          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="font-editorial text-lg md:text-[22px] font-semibold tracking-[0.06em] text-[#141413] dark:text-[#F2F0EC] whitespace-nowrap shrink-0"
          >
            {settings.logoText || settings.storeName}
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 lg:gap-8 text-[12px] tracking-[0.1em] uppercase text-[#565149] dark:text-[#BDB7AE]"
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLink(e, item.href)}
                className="whitespace-nowrap shrink-0 py-1 hover:text-[#141413] dark:hover:text-[#F2F0EC] relative after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 hover:after:w-full after:bg-current after:transition-all after:duration-200 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Minimal functional icon controls */}
          <div className="flex items-center gap-1 sm:gap-2 md:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search catalog"
              className="p-2 text-[#141413] dark:text-[#F2F0EC] hover:opacity-65 transition-opacity"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="hidden sm:inline-flex p-2 text-[#141413] dark:text-[#F2F0EC] hover:opacity-65 transition-opacity"
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" strokeWidth={1.6} />
              ) : (
                <Moon className="w-[18px] h-[18px]" strokeWidth={1.6} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping bag with ${cartCount} items`}
              className="inline-flex items-center gap-1.5 p-2 text-[#141413] dark:text-[#F2F0EC] hover:opacity-65 transition-opacity whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span className="text-[12px] font-medium tabular-nums">({cartCount})</span>
            </button>
            <a
              href="/admin"
              onClick={(e) => handleLink(e, '/admin')}
              aria-label="Admin portal"
              title="Admin Portal"
              className="hidden sm:inline-flex p-2 text-[#141413] dark:text-[#F2F0EC] hover:opacity-65 transition-opacity"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </a>
          </div>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-[#F7F6F3] dark:bg-[#141413] border-r border-[#E3DFD8] dark:border-[#292825] flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#E3DFD8] dark:border-[#292825]">
                <span className="font-editorial text-lg tracking-[0.06em]">
                  {settings.logoText}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 -mr-1.5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex flex-col mt-6 divide-y divide-[#E3DFD8] dark:divide-[#292825]">
                {navLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleLink(e, item.href)}
                    className="py-3.5 text-sm uppercase tracking-[0.1em] text-[#141413] dark:text-[#F2F0EC]"
                  >
                    {item.label}
                  </a>
                ))}
                <a
                  href="/cart"
                  onClick={(e) => handleLink(e, '/cart')}
                  className="py-3.5 text-sm uppercase tracking-[0.1em] text-[#141413] dark:text-[#F2F0EC]"
                >
                  Bag ({cartCount})
                </a>
                <a
                  href="/admin"
                  onClick={(e) => handleLink(e, '/admin')}
                  className="py-3.5 text-sm uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#A8A29A]"
                >
                  Admin Portal
                </a>
              </nav>
            </div>

            <div className="pt-6 border-t border-[#E3DFD8] dark:border-[#292825] flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.08em] text-[#6B645A] dark:text-[#A8A29A]">
                Appearance
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs border border-[#D4CFC7] dark:border-[#34322E]"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
