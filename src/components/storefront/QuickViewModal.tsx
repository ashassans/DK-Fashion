import { useEffect, useState } from 'react';
import { ArrowRight, Minus, Plus, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  calculateDiscountPercent,
  formatBDT,
  getColorHex,
  getEffectivePrice,
  getStockLabel,
} from '../../lib/pricing';
import { navigate } from '../../lib/router';
import { SafeImage } from '../ui/SafeImage';

export function QuickViewModal() {
  const { settings, quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedSize(quickViewProduct.sizes[0] || 'One Size');
      setSelectedColor(quickViewProduct.colors[0] || 'Standard');
      setQty(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const effectivePrice = getEffectivePrice(product.regularPrice, product.salePrice);
  const discount = calculateDiscountPercent(product.regularPrice, product.salePrice);
  const stock = getStockLabel(product.stockQuantity);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.name}`}
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => setQuickViewProduct(null)}
      />

      <div className="relative z-10 w-full max-w-3xl bg-[#F7F6F3] dark:bg-[#141413] border border-[#E3DFD8] dark:border-[#292825] grid grid-cols-1 md:grid-cols-2 max-h-[90vh] overflow-y-auto animate-soft-fade">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-20 p-2 bg-[#F7F6F3]/90 dark:bg-[#141413]/90 border border-[#E3DFD8] dark:border-[#292825] hover:opacity-70"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[3/4] md:aspect-auto md:min-h-[460px] bg-[#EFECE6] dark:bg-[#1B1A18]">
          <SafeImage
            src={product.images[0]?.imageUrl}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover object-top"
          />
        </div>

        <div className="p-6 md:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E]">
              {product.categoryName} · {product.sku}
            </p>
            <h2 className="font-editorial text-2xl mt-1.5 leading-tight">{product.name}</h2>

            <div className="mt-3 flex items-baseline gap-2.5 tabular-nums">
              <span className="text-lg font-semibold">
                {formatBDT(effectivePrice, settings.currencySymbol)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-sm text-[#7A746A] line-through">
                    {formatBDT(product.regularPrice, settings.currencySymbol)}
                  </span>
                  <span className="text-xs uppercase tracking-[0.08em] text-[#991B1B] dark:text-[#FCA5A5]">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm text-[#4C4841] dark:text-[#BDB7AE] leading-relaxed">
              {product.shortDescription || product.description}
            </p>

            {/* Color selector */}
            <div className="mt-5">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] mb-2">
                Color — <span className="text-[#141413] dark:text-[#F2F0EC]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs border transition-colors ${
                      selectedColor === color
                        ? 'border-[#141413] dark:border-[#F2F0EC] bg-[#EFECE6] dark:bg-[#232220]'
                        : 'border-[#D4CFC7] dark:border-[#34322E] hover:border-[#141413] dark:hover:border-[#F2F0EC]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 border border-black/15"
                      style={{ backgroundColor: getColorHex(color) }}
                    />
                    <span>{color}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div className="mt-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] mb-2">
                Size
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`min-w-[42px] px-3 py-1.5 text-xs border transition-colors ${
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

            <p
              className={`mt-4 text-xs font-medium ${
                stock.tone === 'out_of_stock'
                  ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  : stock.tone === 'low_stock'
                  ? 'text-[#A16207] dark:text-[#FCD34D]'
                  : 'text-[#1F5E3B] dark:text-[#86EFAC]'
              }`}
            >
              {stock.label}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex gap-2.5">
              <div className="inline-flex items-center border border-[#D4CFC7] dark:border-[#34322E]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3 py-2.5 hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-sm tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stockQuantity), q + 1))}
                  aria-label="Increase quantity"
                  className="px-3 py-2.5 hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                disabled={product.stockQuantity <= 0}
                onClick={() => {
                  addToCart(product, selectedSize, selectedColor, qty);
                  setQuickViewProduct(null);
                }}
                className="flex-1 py-3 px-5 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em] disabled:opacity-45 hover:opacity-85 transition-opacity"
              >
                {product.stockQuantity <= 0 ? 'Sold Out' : 'Add to Bag'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setQuickViewProduct(null);
                navigate(`/product/${product.slug}`);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-xs uppercase tracking-[0.12em] border border-[#D4CFC7] dark:border-[#34322E] hover:bg-[#EFECE6] dark:hover:bg-[#232220] transition-colors"
            >
              <span>View Full Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
