import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateCartTotals, formatBDT } from '../../lib/pricing';
import { navigate } from '../../lib/router';
import { SafeImage } from '../ui/SafeImage';

export function CartView() {
  const { settings, cart, updateCartQty, removeFromCart, clearCart } = useStore();
  const totals = calculateCartTotals(
    cart,
    'Dhaka',
    '',
    settings.deliveryFeeDhaka,
    settings.deliveryFeeOutside,
    settings.freeDeliveryThreshold,
  );

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-editorial text-4xl">Your Bag is Empty</h1>
        <p className="text-sm text-[#6B645A] dark:text-[#9C968E] mt-3">
          Discover outerwear, knitwear, and heavyweight streetwear crafted for everyday structure.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-7 inline-flex items-center gap-2 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] px-7 py-3.5 text-xs uppercase tracking-[0.12em]"
        >
          <span>Explore Collection</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-10 md:py-14">
      <div className="flex items-end justify-between pb-6 border-b border-[#E3DFD8] dark:border-[#292825]">
        <div>
          <h1 className="font-editorial text-3xl md:text-4xl">Shopping Bag</h1>
          <p className="text-xs text-[#6B645A] dark:text-[#9C968E] mt-1 tabular-nums">
            {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-xs uppercase tracking-[0.1em] text-[#6B645A] hover:text-[#B91C1C] transition-colors"
        >
          Clear Bag
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8">
        <div className="lg:col-span-8 divide-y divide-[#E3DFD8] dark:divide-[#292825]">
          {cart.map((item) => (
            <div key={item.key} className="py-5 flex gap-5">
              <button
                type="button"
                onClick={() => navigate(`/product/${item.slug}`)}
                className="w-24 h-32 bg-[#EFECE6] dark:bg-[#1C1B19] border border-[#E3DFD8] dark:border-[#292825] overflow-hidden shrink-0"
              >
                <SafeImage
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover object-top"
                />
              </button>
              <div className="flex-1 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${item.slug}`)}
                      className="text-base font-medium hover:opacity-70 text-left"
                    >
                      {item.name}
                    </button>
                    <p className="text-xs text-[#6B645A] dark:text-[#9C968E] mt-1">
                      Size: {item.size} · Color: {item.color} · <span className="font-mono">{item.sku}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.key)}
                    aria-label={`Remove ${item.name}`}
                    className="p-1 text-[#7A746A] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center border border-[#D4CFC7] dark:border-[#34322E]">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.key, item.quantity - 1)}
                      aria-label={`Decrease quantity for ${item.name}`}
                      className="px-3 py-1.5 hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-4 text-sm tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.key, item.quantity + 1)}
                      aria-label={`Increase quantity for ${item.name}`}
                      className="px-3 py-1.5 hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-base font-semibold tabular-nums">
                    {formatBDT(item.unitPrice * item.quantity, settings.currencySymbol)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 bg-[#F2F0EC] dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6 h-fit space-y-4">
          <h2 className="font-editorial text-2xl">Order Summary</h2>
          <div className="space-y-2.5 text-sm pt-2 border-t border-[#DED9D0] dark:border-[#292825]">
            <div className="flex justify-between tabular-nums">
              <span className="text-[#5F5A52] dark:text-[#A8A29A]">Subtotal</span>
              <span>{formatBDT(totals.subtotal, settings.currencySymbol)}</span>
            </div>
            <div className="flex justify-between tabular-nums">
              <span className="text-[#5F5A52] dark:text-[#A8A29A]">Estimated Delivery (Dhaka)</span>
              <span>
                {totals.deliveryFee === 0
                  ? 'Free'
                  : formatBDT(totals.deliveryFee, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-3 border-t border-[#DED9D0] dark:border-[#292825] tabular-nums">
              <span>Total</span>
              <span>{formatBDT(totals.total, settings.currencySymbol)}</span>
            </div>
          </div>

          <p className="text-xs text-[#6B645A] dark:text-[#9C968E]">
            Promo codes <span className="font-mono">WELCOME10</span> and <span className="font-mono">DHAKA500</span> can be applied at checkout.
          </p>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs font-medium uppercase tracking-[0.14em] hover:opacity-85 transition-opacity"
          >
            <span>Proceed to Demo Checkout</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </aside>
      </div>
    </div>
  );
}
