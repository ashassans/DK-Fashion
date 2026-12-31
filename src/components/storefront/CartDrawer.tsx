import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateCartTotals, formatBDT } from '../../lib/pricing';
import { navigate } from '../../lib/router';
import { SafeImage } from '../ui/SafeImage';

export function CartDrawer() {
  const {
    settings,
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
  } = useStore();

  if (!cartOpen) return null;

  const totals = calculateCartTotals(
    cart,
    'Dhaka',
    '',
    settings.deliveryFeeDhaka,
    settings.deliveryFeeOutside,
    settings.freeDeliveryThreshold,
  );
  const progressPct = Math.min(
    100,
    Math.round((totals.subtotal / Math.max(1, settings.freeDeliveryThreshold)) * 100),
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md h-full bg-[#F7F6F3] dark:bg-[#141413] border-l border-[#E3DFD8] dark:border-[#292825] flex flex-col">
        <div className="px-6 py-5 border-b border-[#E3DFD8] dark:border-[#292825] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-xl">Shopping Bag</h2>
            <p className="text-xs text-[#6B645A] dark:text-[#9C968E] mt-0.5 tabular-nums">
              {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 -mr-2 hover:opacity-65 transition-opacity"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-3.5 bg-[#EFECE6] dark:bg-[#1B1A18] border-b border-[#E3DFD8] dark:border-[#292825]">
            <p className="text-xs text-[#3D3A35] dark:text-[#D5D0C7] tabular-nums">
              {totals.freeDeliveryRemaining > 0
                ? `Add ${formatBDT(totals.freeDeliveryRemaining, settings.currencySymbol)} more for complimentary Dhaka delivery.`
                : 'You qualify for complimentary Dhaka delivery.'}
            </p>
            <div className="mt-2 h-1 bg-[#D8D3C9] dark:bg-[#2F2D2A] overflow-hidden">
              <div
                className="h-full bg-[#141413] dark:bg-[#F2F0EC] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="font-editorial text-2xl text-[#141413] dark:text-[#F2F0EC]">
                Your bag is empty
              </p>
              <p className="text-sm text-[#6B645A] dark:text-[#9C968E] mt-2 max-w-xs">
                Explore our seasonal drop of deconstructed outerwear, knitwear, and heavyweight fleece.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-6 px-6 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em] hover:opacity-85 transition-opacity"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E3DFD8] dark:divide-[#292825]">
              {cart.map((item) => (
                <li key={item.key} className="py-4 flex gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate(`/product/${item.slug}`);
                    }}
                    className="w-20 h-24 bg-[#EFECE6] dark:bg-[#1C1B19] border border-[#E3DFD8] dark:border-[#292825] overflow-hidden shrink-0"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackLabel={item.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{item.name}</p>
                        <p className="text-xs text-[#6B645A] dark:text-[#9C968E] mt-0.5">
                          {item.size} · {item.color}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#7A746A] hover:text-[#B91C1C] transition-colors p-0.5 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-3">
                      <div className="inline-flex items-center border border-[#D4CFC7] dark:border-[#34322E]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="p-1.5 hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="p-1.5 hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-medium tabular-nums">
                        {formatBDT(item.unitPrice * item.quantity, settings.currencySymbol)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E3DFD8] dark:border-[#292825] bg-[#F7F6F3] dark:bg-[#141413] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5F5A52] dark:text-[#A8A29A]">Subtotal</span>
              <span className="font-semibold tabular-nums">
                {formatBDT(totals.subtotal, settings.currencySymbol)}
              </span>
            </div>
            <p className="text-[11px] text-[#6B645A] dark:text-[#8E8880]">
              Demo checkout calculates delivery & promo codes at the next step. No real charges.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="py-3 px-4 text-xs uppercase tracking-[0.12em] border border-[#141413] dark:border-[#F2F0EC] hover:bg-[#EFECE6] dark:hover:bg-[#232220] transition-colors whitespace-nowrap"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="inline-flex items-center justify-center gap-1.5 py-3 px-4 text-xs uppercase tracking-[0.12em] bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] hover:opacity-85 transition-opacity whitespace-nowrap"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
