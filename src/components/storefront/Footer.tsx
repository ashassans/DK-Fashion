import { ArrowUpRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { navigate } from '../../lib/router';

export function Footer() {
  const { settings, theme, toggleTheme } = useStore();

  const link = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <footer className="bg-[#EFECE6] dark:bg-[#141413] border-t border-[#E3DFD8] dark:border-[#292825] text-[#141413] dark:text-[#F2F0EC]">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-14 md:py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          <div>
            <p className="font-editorial text-2xl tracking-[0.06em] mb-3">
              {settings.logoText || settings.storeName}
            </p>
            <p className="text-sm text-[#5F5A52] dark:text-[#A8A29A] leading-relaxed max-w-xs">
              {settings.tagline}. Demo storefront configured for BDT (৳) pricing and external REST automation.
            </p>
            <p className="text-xs text-[#6B645A] dark:text-[#8E8880] mt-4">
              {settings.address}
            </p>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#8E8880] mb-4">
              Collections
            </p>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/shop" onClick={link('/shop')} className="hover:opacity-65 transition-opacity">
                  All Releases
                </a>
              </li>
              <li>
                <a href="/category/outerwear" onClick={link('/category/outerwear')} className="hover:opacity-65 transition-opacity">
                  Outerwear
                </a>
              </li>
              <li>
                <a href="/category/knitwear" onClick={link('/category/knitwear')} className="hover:opacity-65 transition-opacity">
                  Knitwear
                </a>
              </li>
              <li>
                <a href="/category/heavy-fleece" onClick={link('/category/heavy-fleece')} className="hover:opacity-65 transition-opacity">
                  Heavy Fleece
                </a>
              </li>
              <li>
                <a href="/category/tailoring" onClick={link('/category/tailoring')} className="hover:opacity-65 transition-opacity">
                  Tailoring
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#8E8880] mb-4">
              Information
            </p>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/about" onClick={link('/about')} className="hover:opacity-65 transition-opacity">
                  About the House
                </a>
              </li>
              <li>
                <a href="/contact" onClick={link('/contact')} className="hover:opacity-65 transition-opacity">
                  Contact Studio
                </a>
              </li>
              <li>
                <a href="/privacy" onClick={link('/privacy')} className="hover:opacity-65 transition-opacity">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" onClick={link('/terms')} className="hover:opacity-65 transition-opacity">
                  Terms & Returns
                </a>
              </li>
              <li>
                <a href="/admin" onClick={link('/admin')} className="hover:opacity-65 transition-opacity">
                  Admin Console
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#8E8880] mb-4">
              Connect
            </p>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  className="hover:opacity-65 transition-opacity"
                >
                  {settings.email}
                </a>
              </li>
              <li className="text-[#5F5A52] dark:text-[#A8A29A] tabular-nums">
                {settings.phone}
              </li>
              {settings.facebookUrl && (
                <li>
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 hover:opacity-65 transition-opacity"
                  >
                    <span>Facebook Page</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </li>
              )}
            </ul>
            <button
              type="button"
              onClick={toggleTheme}
              className="mt-6 px-3.5 py-2 text-xs uppercase tracking-[0.1em] border border-[#CFC9BF] dark:border-[#34322E] hover:bg-[#141413] hover:text-[#F7F6F3] dark:hover:bg-[#F2F0EC] dark:hover:text-[#0F0F0E] transition-colors"
            >
              {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
            </button>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-[#DED9D0] dark:border-[#292825] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#6B645A] dark:text-[#8E8880]">
          <span>© {new Date().getFullYear()} {settings.storeName}. Demo storefront — prices in {settings.currencyCode} ({settings.currencySymbol}).</span>
          <span>No real payments are processed on this demo site.</span>
        </div>
      </div>
    </footer>
  );
}
