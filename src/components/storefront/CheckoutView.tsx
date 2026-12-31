import { useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { calculateCartTotals, formatBDT } from '../../lib/pricing';
import { navigate } from '../../lib/router';
import type { Order, PaymentMethod } from '../../types/store';
import { SafeImage } from '../ui/SafeImage';

export function CheckoutView() {
  const { settings, cart, clearCart, refreshStore, showToast } = useStore();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const totals = calculateCartTotals(
    cart,
    city,
    appliedPromo,
    settings.deliveryFeeDhaka,
    settings.deliveryFeeOutside,
    settings.freeDeliveryThreshold,
  );

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-editorial text-3xl">No items to checkout</h1>
        <p className="text-sm text-[#6B645A] dark:text-[#9C968E] mt-2">
          Add pieces to your bag before placing a demo order.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em]"
        >
          Go to Shop
        </button>
      </div>
    );
  }

  const handleApplyPromo = () => {
    setAppliedPromo(promoInput.trim().toUpperCase());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    const res = await apiRequest<Order>('/api/store/orders', {
      method: 'POST',
      body: JSON.stringify({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        shippingAddress: shippingAddress.trim(),
        city: city.trim(),
        notes: notes.trim(),
        promoCode: appliedPromo,
        paymentMethod,
        items: cart.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
        })),
      }),
    });

    setSubmitting(false);
    if (res.success && res.data) {
      clearCart();
      await refreshStore();
      showToast(`Order ${res.data.orderNumber} confirmed!`, 'success');
      navigate(`/order-confirmation/${encodeURIComponent(res.data.orderNumber)}`);
    } else {
      const detail = res.errors?.map((er) => er.message).join(' ');
      setFormError(detail || res.message || 'Could not place demo order.');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-10 md:py-14">
      <button
        type="button"
        onClick={() => navigate('/cart')}
        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[#6B645A] hover:text-[#141413] dark:hover:text-[#F2F0EC] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Return to Bag</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          <div>
            <h1 className="font-editorial text-3xl md:text-4xl">Demo Checkout</h1>
            <div className="mt-3 p-3.5 border border-[#D9C7A3] dark:border-[#5C4C2E] bg-[#F7F1E3] dark:bg-[#231F16] flex items-start gap-2.5 text-xs text-[#5B4721] dark:text-[#EAD8B1]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                This is a demonstration storefront. No real payment card or mobile wallet transaction is charged. Orders are saved to the demo database and appear immediately in the Admin Console.
              </span>
            </div>
          </div>

          {formError && (
            <div className="p-3.5 border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2B1414] text-sm text-[#991B1B] dark:text-[#FCA5A5]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
                Full Name *
              </span>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ayesha Rahman"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
                Phone Number *
              </span>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+8801711000000"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
                Email Address *
              </span>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
                City *
              </span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
              >
                <option value="Dhaka">Dhaka (৳{settings.deliveryFeeDhaka} delivery)</option>
                <option value="Chattogram">Chattogram (৳{settings.deliveryFeeOutside} delivery)</option>
                <option value="Sylhet">Sylhet (৳{settings.deliveryFeeOutside} delivery)</option>
                <option value="Rajshahi">Rajshahi (৳{settings.deliveryFeeOutside} delivery)</option>
                <option value="Khulna">Khulna (৳{settings.deliveryFeeOutside} delivery)</option>
                <option value="Other">Other District (৳{settings.deliveryFeeOutside} delivery)</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
              Shipping Address *
            </span>
            <textarea
              rows={3}
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="House, Road, Block, Area, Postal Code"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">
              Delivery Notes (Optional)
            </span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred delivery window or gate instructions"
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
            />
          </label>

          {/* Payment Method */}
          <div className="pt-2">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#5F5A52] dark:text-[#A8A29A] mb-3">
              Demo Payment Option
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  ['cod', 'Cash on Delivery', 'Pay upon parcel arrival'],
                  ['demo_bkash', 'bKash (Demo)', 'Simulated paid status'],
                  ['demo_card', 'Card (Demo)', 'Simulated paid status'],
                ] as Array<[PaymentMethod, string, string]>
              ).map(([value, label, desc]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPaymentMethod(value)}
                  className={`p-3.5 text-left border transition-colors ${
                    paymentMethod === value
                      ? 'border-[#141413] dark:border-[#F2F0EC] bg-[#EFECE6] dark:bg-[#232220]'
                      : 'border-[#D4CFC7] dark:border-[#34322E] hover:border-[#141413]/50'
                  }`}
                >
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-[11px] text-[#6B645A] dark:text-[#9C968E] mt-0.5">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs font-medium uppercase tracking-[0.14em] hover:opacity-85 disabled:opacity-50 transition-opacity"
          >
            {submitting
              ? 'Placing Demo Order…'
              : `Place Demo Order · ${formatBDT(totals.total, settings.currencySymbol)}`}
          </button>
        </form>

        {/* Order Summary Right */}
        <aside className="lg:col-span-5 bg-[#F2F0EC] dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6 h-fit space-y-5">
          <h2 className="font-editorial text-2xl">Summary ({totals.itemCount})</h2>

          <ul className="divide-y divide-[#DED9D0] dark:divide-[#292825] max-h-80 overflow-y-auto">
            {cart.map((item) => (
              <li key={item.key} className="py-3 flex gap-3 items-center">
                <div className="w-14 h-16 bg-[#E8E3DA] dark:bg-[#232220] overflow-hidden shrink-0">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.name}</p>
                  <p className="text-xs text-[#6B645A] dark:text-[#9C968E]">
                    {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
                <span className="text-sm tabular-nums font-medium">
                  {formatBDT(item.unitPrice * item.quantity, settings.currencySymbol)}
                </span>
              </li>
            ))}
          </ul>

          {/* Promo Code */}
          <div className="pt-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (WELCOME10)"
                className="flex-1 px-3 py-2 text-xs uppercase bg-white dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="px-4 py-2 text-xs uppercase tracking-[0.1em] border border-[#141413] dark:border-[#F2F0EC] hover:bg-[#141413] hover:text-[#F7F6F3] dark:hover:bg-[#F2F0EC] dark:hover:text-[#0F0F0E] transition-colors"
              >
                Apply
              </button>
            </div>
            {appliedPromo && (
              <p
                className={`text-xs mt-1.5 ${
                  totals.promo.valid
                    ? 'text-[#1F5E3B] dark:text-[#86EFAC]'
                    : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                }`}
              >
                {totals.promo.message}
              </p>
            )}
          </div>

          <div className="space-y-2 text-sm pt-4 border-t border-[#DED9D0] dark:border-[#292825] tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#5F5A52] dark:text-[#A8A29A]">Subtotal</span>
              <span>{formatBDT(totals.subtotal, settings.currencySymbol)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-[#1F5E3B] dark:text-[#86EFAC]">
                <span>Discount ({totals.promo.code})</span>
                <span>-{formatBDT(totals.discount, settings.currencySymbol)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#5F5A52] dark:text-[#A8A29A]">Delivery ({city})</span>
              <span>
                {totals.deliveryFee === 0
                  ? 'Free'
                  : formatBDT(totals.deliveryFee, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold pt-3 border-t border-[#DED9D0] dark:border-[#292825]">
              <span>Total</span>
              <span>{formatBDT(totals.total, settings.currencySymbol)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
