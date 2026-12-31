import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatBDT, getEffectivePrice } from '../../lib/pricing';
import { navigate } from '../../lib/router';
import { SafeImage } from '../ui/SafeImage';

export function SearchModal() {
  const { settings, products, searchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.categoryName ?? '').toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [products, query]);

  if (!searchOpen) return null;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search catalog"
    >
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={() => setSearchOpen(false)}
      />

      <div className="relative z-10 w-full max-w-2xl bg-[#F7F6F3] dark:bg-[#141413] border border-[#E3DFD8] dark:border-[#292825] shadow-2xl animate-soft-fade">
        <form onSubmit={submitSearch} className="flex items-center gap-3 px-5 py-4 border-b border-[#E3DFD8] dark:border-[#292825]">
          <Search className="w-5 h-5 text-[#6B645A] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search outerwear, hoodies, SKU…"
            className="flex-1 bg-transparent outline-none text-base placeholder:text-[#8E8880]"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 hover:opacity-65"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E]">
              {query.trim() ? `Matches (${matches.length})` : 'Popular Pieces'}
            </span>
            <button
              type="button"
              onClick={submitSearch}
              className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.1em] hover:opacity-65"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {matches.length === 0 ? (
            <p className="text-sm text-[#6B645A] dark:text-[#9C968E] py-8 text-center">
              No pieces matched “{query}”. Try searching for trench, hoodie, knit, or MK-OT-001.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {matches.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/product/${p.slug}`);
                  }}
                  className="flex items-center gap-3 p-2 border border-transparent hover:border-[#E3DFD8] dark:hover:border-[#292825] hover:bg-[#EFECE6]/70 dark:hover:bg-[#1E1D1B] text-left transition-colors"
                >
                  <div className="w-14 h-16 bg-[#EFECE6] dark:bg-[#1C1B19] shrink-0 overflow-hidden">
                    <SafeImage
                      src={p.images[0]?.imageUrl}
                      alt={p.name}
                      fallbackLabel={p.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-[#6B645A] dark:text-[#9C968E]">{p.categoryName}</p>
                    <p className="text-xs font-semibold tabular-nums mt-0.5">
                      {formatBDT(getEffectivePrice(p.regularPrice, p.salePrice), settings.currencySymbol)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
