import { Eye, Plus } from 'lucide-react';
import type { Product } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import {
  calculateDiscountPercent,
  formatBDT,
  getColorHex,
  getEffectivePrice,
} from '../../lib/pricing';
import { navigate } from '../../lib/router';
import { SafeImage } from '../ui/SafeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { settings, addToCart, setQuickViewProduct } = useStore();
  const discount = calculateDiscountPercent(product.regularPrice, product.salePrice);
  const effectivePrice = getEffectivePrice(product.regularPrice, product.salePrice);
  const primaryImage = product.images[0]?.imageUrl;
  const secondaryImage = product.images[1]?.imageUrl;
  const outOfStock = product.stockQuantity <= 0;

  const openProduct = () => {
    navigate(`/product/${product.slug}`);
  };

  return (
    <article className="group flex flex-col h-full">
      <div className="relative aspect-[3/4] bg-[#EFECE6] dark:bg-[#1A1917] overflow-hidden border border-[#E3DFD8] dark:border-[#292825]">
        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            openProduct();
          }}
          className="block w-full h-full"
          aria-label={`View ${product.name}`}
        >
          <SafeImage
            src={primaryImage}
            alt={product.images[0]?.altText || product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {secondaryImage && (
            <SafeImage
              src={secondaryImage}
              alt={`${product.name} alternate view`}
              fallbackLabel={product.name}
              className="w-full h-full object-cover object-top absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            />
          )}
        </a>

        {/* Single quiet editorial discount / stock label */}
        {(discount > 0 || outOfStock) && (
          <div className="absolute top-3 left-3 bg-[#141413]/90 text-[#F7F6F3] dark:bg-[#F2F0EC]/95 dark:text-[#0F0F0E] px-2 py-0.5 text-[10px] tracking-[0.12em] uppercase tabular-nums pointer-events-none">
            {outOfStock ? 'Sold Out' : `-${discount}%`}
          </div>
        )}

        {/* Hover / focus action bar */}
        <div className="absolute inset-x-0 bottom-0 p-2.5 flex items-center gap-1.5 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100 transition-all duration-200 bg-gradient-to-t from-black/50 via-black/20 to-transparent">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() =>
              addToCart(
                product,
                product.sizes[0] || 'One Size',
                product.colors[0] || 'Standard',
                1,
              )
            }
            className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#F7F6F3] text-[#141413] hover:bg-white disabled:opacity-50 py-2.5 px-3 text-[11px] font-medium uppercase tracking-[0.1em] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{outOfStock ? 'Sold Out' : 'Add to Bag'}</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="inline-flex items-center justify-center bg-[#141413] text-[#F7F6F3] hover:bg-[#2A2926] p-2.5 transition-colors shrink-0"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unboxed editorial metadata */}
      <div className="pt-3.5 flex flex-col flex-1 justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] truncate">
            {product.categoryName}
          </p>
          <a
            href={`/product/${product.slug}`}
            onClick={(e) => {
              e.preventDefault();
              openProduct();
            }}
            className="mt-1 block text-[14px] md:text-[15px] font-medium text-[#141413] dark:text-[#F2F0EC] leading-snug hover:opacity-70 transition-opacity"
          >
            {product.name}
          </a>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[14px] font-semibold text-[#141413] dark:text-[#F2F0EC]">
              {formatBDT(effectivePrice, settings.currencySymbol)}
            </span>
            {discount > 0 && (
              <span className="text-[12px] text-[#7A746A] dark:text-[#8E8880] line-through">
                {formatBDT(product.regularPrice, settings.currencySymbol)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1" aria-label={`Colors: ${product.colors.join(', ')}`}>
            {product.colors.slice(0, 4).map((color) => (
              <span
                key={color}
                title={color}
                className="w-2.5 h-2.5 border border-[#C7C1B7] dark:border-[#494641]"
                style={{ backgroundColor: getColorHex(color) }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
