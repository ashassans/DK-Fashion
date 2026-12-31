import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { formatBDT } from '../../lib/pricing';
import { navigate } from '../../lib/router';
import type { OrderItem } from '../../types/store';
import { SafeImage } from '../ui/SafeImage';

interface PublicOrderReceipt {
  orderNumber: string;
  customerName: string;
  city: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  promoCode: string | null;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
  items: OrderItem[];
}

export function OrderConfirmationView({ orderNumber }: { orderNumber: string }) {
  const { settings } = useStore();
  const [order, setOrder] = useState<PublicOrderReceipt | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const res = await apiRequest<PublicOrderReceipt>(
        `/api/store/orders/${encodeURIComponent(orderNumber)}`,
      );
      if (!active) return;
      setOrder(res.success && res.data ? res.data : null);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [orderNumber]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center text-sm text-[#6B645A]">
        Loading order receipt…
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <h1 className="font-editorial text-3xl">Order Not Found</h1>
        <p className="text-sm text-[#6B645A] mt-2">
          We could not find order reference {orderNumber}.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em]"
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12 md:py-16">
      <div className="border border-[#E3DFD8] dark:border-[#292825] bg-[#F2F0EC] dark:bg-[#171715] p-6 md:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DED9D0] dark:border-[#292825]">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#1F5E3B] dark:text-[#86EFAC] shrink-0 mt-1" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
                Demo Order Confirmed
              </p>
              <h1 className="font-editorial text-3xl mt-1">
                Thank you, {order.customerName}
              </h1>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E]">
              Order Number
            </p>
            <p className="font-mono text-base font-medium mt-0.5">{order.orderNumber}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <p className="uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E]">Status</p>
            <p className="mt-1 font-medium capitalize">{order.orderStatus}</p>
          </div>
          <div>
            <p className="uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E]">Payment</p>
            <p className="mt-1 font-medium uppercase">{order.paymentMethod.replace('demo_', '')}</p>
          </div>
          <div>
            <p className="uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E]">City</p>
            <p className="mt-1 font-medium">{order.city}</p>
          </div>
          <div>
            <p className="uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E]">Date</p>
            <p className="mt-1 font-medium tabular-nums">
              {new Date(order.createdAt).toLocaleDateString('en-GB')}
            </p>
          </div>
        </div>

        <div className="border-t border-[#DED9D0] dark:border-[#292825] pt-5 divide-y divide-[#DED9D0] dark:divide-[#292825]">
          {order.items.map((item) => (
            <div key={item.id} className="py-3.5 flex items-center gap-4">
              <div className="w-14 h-16 bg-[#E8E3DA] dark:bg-[#232220] overflow-hidden shrink-0">
                <SafeImage
                  src={item.productImage}
                  alt={item.productName}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.productName}</p>
                <p className="text-xs text-[#6B645A] dark:text-[#9C968E]">
                  {item.size} · {item.color} · Qty {item.quantity}
                </p>
              </div>
              <span className="text-sm font-medium tabular-nums">
                {formatBDT(item.lineTotal, settings.currencySymbol)}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-[#DED9D0] dark:border-[#292825] pt-4 space-y-2 text-sm tabular-nums">
          <div className="flex justify-between">
            <span className="text-[#5F5A52] dark:text-[#A8A29A]">Subtotal</span>
            <span>{formatBDT(order.subtotal, settings.currencySymbol)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-[#1F5E3B] dark:text-[#86EFAC]">
              <span>Discount {order.promoCode ? `(${order.promoCode})` : ''}</span>
              <span>-{formatBDT(order.discount, settings.currencySymbol)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#5F5A52] dark:text-[#A8A29A]">Delivery</span>
            <span>
              {order.deliveryFee === 0
                ? 'Free'
                : formatBDT(order.deliveryFee, settings.currencySymbol)}
            </span>
          </div>
          <div className="flex justify-between text-base font-semibold pt-2 border-t border-[#DED9D0] dark:border-[#292825]">
            <span>Total</span>
            <span>{formatBDT(order.total, settings.currencySymbol)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em]"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-6 py-3 border border-[#CFC9BF] dark:border-[#34322E] text-xs uppercase tracking-[0.12em]"
          >
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
