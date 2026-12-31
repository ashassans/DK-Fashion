import { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import {
  calculateDiscountPercent,
  formatBDT,
  getColorHex,
  getEffectivePrice,
  getStockLabel,
} from '../../lib/pricing';
import { navigate } from '../../lib/router';
import type { Product } from '../../types/store';
import { SafeImage } from '../ui/SafeImage';
import { ProductCard } from './ProductCard';

export function ProductDetailView({ slug }: { slug: string }) {
  const { settings, addToCart } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      const res = await apiRequest<{ product: Product; related: Product[] }>(
        `/api/store/products/${encodeURIComponent(slug)}`,
      );
      if (!active) return;
      if (res.success && res.data) {
        setProduct(res.data.product);
        setRelated(res.data.related);
        setActiveImageIdx(0);
        setSelectedSize(res.data.product.sizes[0] || 'One Size');
        setSelectedColor(res.data.product.colors[0] || 'Standard');
        setQty(1);
      } else {
        setError(res.message || 'Product not found');
      }
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
        <div className="lg:col-span-7 aspect-[3/4] bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
        <div className="lg:col-span-5 space-y-4">
          <div className="h-4 w-32 bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
          <div className="h-10 w-3/4 bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
          <div className="h-24 w-full bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <p className="font-editorial text-3xl">Piece Not Found</p>
        <p className="text-sm text-[#6B645A] dark:text-[#9C968E] mt-2">
          {error || 'This product may have been archived or moved.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em]"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const images = product.images.length > 0 ? product.images : [{ id: 'empty', productId: product.id, imageUrl: '', publicId: '', altText: product.name, sortOrder: 0 }];
  const currentImg = images[activeImageIdx] ?? images[0]!;
  const effectivePrice = getEffectivePrice(product.regularPrice, product.salePrice);
  const discount = calculateDiscountPercent(product.regularPrice, product.salePrice);
  const stock = getStockLabel(product.stockQuantity);
  const outOfStock = product.stockQuantity <= 0;

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-8 md:py-12 pb-24 lg:pb-16">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E] hover:text-[#141413] dark:hover:text-[#F2F0EC] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Catalog</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
        {/* Gallery Left */}
        <div className="lg:col-span-7 space-y-3">
          <div className="aspect-[3/4] max-h-[760px] w-full bg-[#EFECE6] dark:bg-[#1A1917] border border-[#E3DFD8] dark:border-[#292825] overflow-hidden">
            <SafeImage
              src={currentImg.imageUrl}
              alt={currentImg.altText || product.name}
              loading="eager"
              fallbackLabel={product.name}
              className="w-full h-full object-cover object-top"
            />
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`aspect-[3/4] bg-[#EFECE6] dark:bg-[#1A1917] border overflow-hidden transition-all ${
                    idx === activeImageIdx
                      ? 'border-[#141413] dark:border-[#F2F0EC] opacity-100'
                      : 'border-[#E3DFD8] dark:border-[#292825] opacity-65 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img.imageUrl}
                    alt={img.altText || `${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Purchase Module Right */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
          <div className="pb-5 border-b border-[#E3DFD8] dark:border-[#292825]">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
              {product.categoryName} · <span className="font-mono">{product.sku}</span>
            </p>
            <h1 className="font-editorial text-3xl md:text-4xl mt-2 leading-tight">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold">
                {formatBDT(effectivePrice, settings.currencySymbol)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-base text-[#7A746A] line-through">
                    {formatBDT(product.regularPrice, settings.currencySymbol)}
                  </span>
                  <span className="text-xs font-medium uppercase tracking-[0.1em] text-[#991B1B] dark:text-[#FCA5A5]">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-[15px] text-[#4C4841] dark:text-[#C5BFB6] leading-relaxed">
            {product.description}
          </p>

          {/* Color selection */}
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E] mb-2.5">
              Color — <span className="text-[#141413] dark:text-[#F2F0EC] font-medium">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs border transition-colors ${
                    selectedColor === color
                      ? 'border-[#141413] dark:border-[#F2F0EC] bg-[#EFECE6] dark:bg-[#232220]'
                      : 'border-[#D4CFC7] dark:border-[#34322E] hover:border-[#141413] dark:hover:border-[#F2F0EC]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 border border-black/15"
                    style={{ backgroundColor: getColorHex(color) }}
                  />
                  <span>{color}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Size selection */}
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E] mb-2.5">
              Size — <span className="text-[#141413] dark:text-[#F2F0EC] font-medium">{selectedSize}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] px-4 py-2.5 text-xs border transition-colors ${
                    selectedSize === size
                      ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#141413] dark:border-[#F2F0EC]'
                      : 'border-[#D4CFC7] dark:border-[#34322E] hover:border-[#141413] dark:hover:border-[#F2F0EC]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Stock & Actions */}
          <div className="space-y-3 pt-2">
            <p
              className={`text-xs font-medium ${
                stock.tone === 'out_of_stock'
                  ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  : stock.tone === 'low_stock'
                  ? 'text-[#A16207] dark:text-[#FCD34D]'
                  : 'text-[#1F5E3B] dark:text-[#86EFAC]'
              }`}
            >
              {stock.label} · {product.stockQuantity} units available
            </p>

            <div className="flex gap-3">
              <div className="inline-flex items-center border border-[#D4CFC7] dark:border-[#34322E]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3.5 py-3 hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stockQuantity), q + 1))}
                  aria-label="Increase quantity"
                  className="px-3.5 py-3 hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product, selectedSize, selectedColor, qty)}
                className="flex-1 py-3.5 px-6 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs font-medium uppercase tracking-[0.14em] hover:opacity-85 disabled:opacity-45 transition-opacity"
              >
                {outOfStock ? 'Out of Stock' : 'Add to Bag'}
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E3DFD8] dark:border-[#292825] space-y-3 text-xs text-[#5A554D] dark:text-[#A8A29A]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Dhaka delivery {formatBDT(settings.deliveryFeeDhaka, settings.currencySymbol)} (free over {formatBDT(settings.freeDeliveryThreshold, settings.currencySymbol)}). Outside Dhaka {formatBDT(settings.deliveryFeeOutside, settings.currencySymbol)}.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
              <span>Demo storefront: Cash on Delivery and simulated payment options are supported with zero real charges.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E3DFD8] dark:border-[#292825]">
          <h2 className="font-editorial text-2xl md:text-3xl mb-8">Related Pieces</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile sticky buy bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#F7F6F3]/95 dark:bg-[#141413]/95 backdrop-blur-md border-t border-[#E3DFD8] dark:border-[#292825] px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs truncate">{product.name}</p>
          <p className="text-sm font-semibold tabular-nums">
            {formatBDT(effectivePrice, settings.currencySymbol)}
          </p>
        </div>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => addToCart(product, selectedSize, selectedColor, qty)}
          className="px-5 py-2.5 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-[11px] font-medium uppercase tracking-[0.12em] whitespace-nowrap disabled:opacity-45"
        >
          {outOfStock ? 'Sold Out' : 'Add to Bag'}
        </button>
      </div>
    </div>
  );
}
