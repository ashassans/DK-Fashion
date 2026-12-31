import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { navigate } from '../../lib/router';
import type { Product } from '../../types/store';
import { ProductCard } from './ProductCard';

interface ShopViewProps {
  initialCategorySlug?: string;
  initialSearch?: string;
  mode?: 'shop' | 'category' | 'search';
}

export function ShopView({ initialCategorySlug, initialSearch = '', mode = 'shop' }: ShopViewProps) {
  const { categories } = useStore();
  const [selectedCategory, setSelectedCategory] = useState(initialCategorySlug || '');
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc' | 'name_asc'>('newest');
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(initialCategorySlug || '');
  }, [initialCategorySlug]);

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('limit', '24');
      params.set('sort', sort);
      if (selectedCategory) params.set('category', selectedCategory);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (selectedSize) params.set('size', selectedSize);
      if (selectedColor) params.set('color', selectedColor);

      const res = await apiRequest<Product[]>(`/api/store/products?${params.toString()}`);
      if (!active) return;
      if (res.success && res.data) {
        setItems(res.data);
        setTotal(res.meta?.total ?? res.data.length);
      } else {
        setItems([]);
        setTotal(0);
      }
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [selectedCategory, searchQuery, selectedSize, selectedColor, sort]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === selectedCategory || c.id === selectedCategory),
    [categories, selectedCategory],
  );

  const pageTitle =
    mode === 'search' && searchQuery
      ? `Search: “${searchQuery}”`
      : activeCategoryObj
      ? activeCategoryObj.name
      : 'All Releases';

  const pageSubtitle =
    activeCategoryObj?.description ||
    'Modular outerwear, heavyweight fleece, knitwear, and tailored trousers crafted in limited seasonal runs.';

  const resetFilters = () => {
    setSelectedCategory('');
    setSelectedSize('');
    setSelectedColor('');
    setSearchQuery('');
    setSort('newest');
    if (mode !== 'shop') navigate('/shop');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-10 md:py-14">
      <div className="pb-8 border-b border-[#E3DFD8] dark:border-[#292825] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E] tabular-nums">
            Catalog · {total} {total === 1 ? 'piece' : 'pieces'}
          </p>
          <h1 className="font-editorial text-3xl md:text-5xl mt-1.5 tracking-[-0.01em]">
            {pageTitle}
          </h1>
          <p className="text-sm text-[#5A554D] dark:text-[#A8A29A] mt-2.5 leading-relaxed">
            {pageSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A746A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name or SKU…"
              aria-label="Filter catalog by name or SKU"
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
            />
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.1em] border border-[#D4CFC7] dark:border-[#34322E] hover:bg-[#EFECE6] dark:hover:bg-[#1F1E1C]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            aria-label="Sort products"
            className="px-3.5 py-2.5 text-xs uppercase tracking-[0.08em] bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A–Z</option>
          </select>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap items-center gap-1.5 py-5 border-b border-[#E3DFD8] dark:border-[#292825]">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('');
            navigate('/shop');
          }}
          className={`px-3.5 py-1.5 text-[11px] uppercase tracking-[0.1em] border transition-colors ${
            !selectedCategory
              ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#141413] dark:border-[#F2F0EC]'
              : 'border-[#D4CFC7] dark:border-[#34322E] hover:border-[#141413] dark:hover:border-[#F2F0EC]'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setSelectedCategory(cat.slug);
              navigate(`/category/${cat.slug}`);
            }}
            className={`px-3.5 py-1.5 text-[11px] uppercase tracking-[0.1em] border transition-colors ${
              selectedCategory === cat.slug || selectedCategory === cat.id
                ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#141413] dark:border-[#F2F0EC]'
                : 'border-[#D4CFC7] dark:border-[#34322E] hover:border-[#141413] dark:hover:border-[#F2F0EC]'
            }`}
          >
            {cat.name}
          </button>
        ))}

        {(selectedCategory || selectedSize || selectedColor || searchQuery) && (
          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.1em] text-[#6B645A] hover:text-[#141413] dark:hover:text-[#F2F0EC]"
          >
            <X className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Expandable variant filters */}
      {filtersOpen && (
        <div className="py-5 px-5 bg-[#EFECE6] dark:bg-[#171715] border-b border-[#E3DFD8] dark:border-[#292825] grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E] mb-2">
              Size
            </p>
            <div className="flex flex-wrap gap-1.5">
              {['S', 'M', 'L', 'XL', '28', '30', '32', '34'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize((curr) => (curr === sz ? '' : sz))}
                  className={`px-3 py-1.5 text-xs border ${
                    selectedSize === sz
                      ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#141413]'
                      : 'bg-white dark:bg-[#0F0F0E] border-[#D4CFC7] dark:border-[#34322E]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E] mb-2">
              Color
            </p>
            <div className="flex flex-wrap gap-1.5">
              {['Sand', 'Camel', 'Bone', 'Oatmeal', 'Stone', 'Charcoal', 'Slate', 'Olive', 'Espresso'].map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSelectedColor((curr) => (curr === col ? '' : col))}
                  className={`px-3 py-1.5 text-xs border ${
                    selectedColor === col
                      ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#141413]'
                      : 'bg-white dark:bg-[#0F0F0E] border-[#D4CFC7] dark:border-[#34322E]'
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results grid */}
      <div className="pt-8">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[3/4] bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
                <div className="h-3 w-20 bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
                <div className="h-4 w-3/4 bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-20 text-center border border-[#E3DFD8] dark:border-[#292825] bg-[#F2F0EC] dark:bg-[#141413]">
            <p className="font-editorial text-2xl">No matching pieces</p>
            <p className="text-sm text-[#6B645A] dark:text-[#9C968E] mt-2">
              Try clearing a filter or broadening your search term.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 px-6 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
