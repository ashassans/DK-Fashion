import { useState } from 'react';
import { Eye, X } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { formatBDT } from '../../../lib/pricing';
import type { Order, OrderStatus, StoreSettings } from '../../../types/store';
import { SafeImage } from '../../ui/SafeImage';

interface OrdersTabProps {
  orders: Order[];
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
  showToast: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

const ALL_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function OrdersTab({ orders, settings, onRefresh, showToast }: OrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selected, setSelected] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = orders.filter(
    (o) => statusFilter === 'all' || o.orderStatus === statusFilter,
  );

  const updateStatus = async (order: Order, nextStatus: OrderStatus) => {
    setUpdatingId(order.id);
    const res = await apiRequest<Order>(`/api/v1/orders/${order.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ order_status: nextStatus }),
    });
    setUpdatingId(null);
    if (res.success && res.data) {
      showToast(`Order ${order.orderNumber} updated to ${nextStatus}.`, 'success');
      if (selected?.id === order.id) setSelected(res.data);
      await onRefresh();
    } else {
      showToast(res.message || 'Status update failed.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5">
        {(['all', ...ALL_STATUSES] as Array<'all' | OrderStatus>).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 text-[11px] uppercase tracking-[0.1em] border transition-colors ${
              statusFilter === st
                ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] border-[#141413] dark:border-[#F2F0EC]'
                : 'border-[#D4CFC7] dark:border-[#34322E] bg-white dark:bg-[#171715]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] border-b border-[#E3DFD8] dark:border-[#292825]">
              <th className="text-left px-5 py-3 font-medium">Order</th>
              <th className="text-left px-4 py-3 font-medium">Customer</th>
              <th className="text-left px-4 py-3 font-medium">Payment</th>
              <th className="text-left px-4 py-3 font-medium">Status</th>
              <th className="text-right px-4 py-3 font-medium">Total</th>
              <th className="text-right px-5 py-3 font-medium">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6] dark:divide-[#292825]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[#6B645A]">
                  No orders in this status.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#F7F6F3] dark:hover:bg-[#1F1E1C]">
                  <td className="px-5 py-3 font-mono text-xs">{o.orderNumber}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{o.customerName}</p>
                    <p className="text-[11px] text-[#6B645A] dark:text-[#9C968E]">
                      {o.city} · {o.customerPhone}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs uppercase">
                    {o.paymentMethod.replace('demo_', '')} · {o.paymentStatus.replace('demo_', '')}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      disabled={updatingId === o.id}
                      value={o.orderStatus}
                      aria-label={`Order status for ${o.orderNumber}`}
                      onChange={(e) => void updateStatus(o, e.target.value as OrderStatus)}
                      className="px-2.5 py-1 text-xs capitalize bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium">
                    {formatBDT(o.total, settings.currencySymbol)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(o)}
                      aria-label={`View order ${o.orderNumber}`}
                      className="p-1.5 border border-[#D4CFC7] dark:border-[#34322E] hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/45" onClick={() => setSelected(null)} />
          <aside className="relative z-10 w-full max-w-md h-full bg-white dark:bg-[#171715] border-l border-[#E3DFD8] dark:border-[#292825] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between pb-4 border-b border-[#E3DFD8] dark:border-[#292825]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A]">Order Detail</p>
                <h2 className="font-mono text-lg font-medium mt-0.5">{selected.orderNumber}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close detail">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5 text-sm">
              <p className="font-medium">{selected.customerName}</p>
              <p className="text-[#5F5A52] dark:text-[#A8A29A]">{selected.customerEmail}</p>
              <p className="text-[#5F5A52] dark:text-[#A8A29A] tabular-nums">{selected.customerPhone}</p>
              <p className="text-[#5F5A52] dark:text-[#A8A29A] pt-1">
                {selected.shippingAddress} ({selected.city})
              </p>
              {selected.notes && (
                <p className="text-xs italic text-[#6B645A] pt-1">Note: {selected.notes}</p>
              )}
            </div>

            <div className="border-t border-[#E3DFD8] dark:border-[#292825] pt-4 divide-y divide-[#EFECE6] dark:divide-[#292825]">
              {selected.items.map((item) => (
                <div key={item.id} className="py-3 flex items-center gap-3">
                  <div className="w-12 h-14 bg-[#EFECE6] dark:bg-[#232220] shrink-0 overflow-hidden">
                    <SafeImage src={item.productImage} alt={item.productName} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.productName}</p>
                    <p className="text-xs text-[#6B645A]">
                      {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums">
                    {formatBDT(item.lineTotal, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-sm pt-3 border-t border-[#E3DFD8] dark:border-[#292825] tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#6B645A]">Subtotal</span>
                <span>{formatBDT(selected.subtotal, settings.currencySymbol)}</span>
              </div>
              {selected.discount > 0 && (
                <div className="flex justify-between text-[#1F5E3B] dark:text-[#86EFAC]">
                  <span>Discount</span>
                  <span>-{formatBDT(selected.discount, settings.currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#6B645A]">Delivery</span>
                <span>{formatBDT(selected.deliveryFee, settings.currencySymbol)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#E3DFD8] dark:border-[#292825]">
                <span>Total</span>
                <span>{formatBDT(selected.total, settings.currencySymbol)}</span>
              </div>
            </div>

            {selected.orderStatus !== 'cancelled' && (
              <button
                type="button"
                onClick={() => void updateStatus(selected, 'cancelled')}
                className="w-full py-2.5 text-xs uppercase tracking-[0.12em] border border-[#B91C1C]/40 text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2B1414]"
              >
                Cancel Order &amp; Restore Stock
              </button>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
