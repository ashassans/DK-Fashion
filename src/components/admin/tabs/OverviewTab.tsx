import { ArrowUpRight } from 'lucide-react';
import { formatBDT } from '../../../lib/pricing';
import type { DashboardStats, StoreSettings } from '../../../types/store';
import { SafeImage } from '../../ui/SafeImage';

interface OverviewTabProps {
  stats: DashboardStats | null;
  settings: StoreSettings;
  onNavigateTab: (tab: 'products' | 'categories' | 'orders' | 'inventory') => void;
}

export function OverviewTab({ stats, settings, onNavigateTab }: OverviewTabProps) {
  if (!stats) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-[#EAE6DE] dark:bg-[#1E1D1B]" />
        ))}
      </div>
    );
  }

  const maxRevenue = Math.max(
    1,
    ...stats.sales.dailySeries.map((d) => d.revenue),
  );

  const cards = [
    {
      label: 'Total Revenue',
      value: formatBDT(stats.sales.totalRevenue, settings.currencySymbol),
      sub: `Avg order ${formatBDT(stats.sales.averageOrderValue, settings.currencySymbol)}`,
      onClick: () => onNavigateTab('orders'),
    },
    {
      label: 'Orders',
      value: String(stats.orders.total),
      sub: `${stats.orders.pending} pending · ${stats.orders.delivered} delivered`,
      onClick: () => onNavigateTab('orders'),
    },
    {
      label: 'Products',
      value: String(stats.products.total),
      sub: `${stats.products.published} published · ${stats.products.draft} draft`,
      onClick: () => onNavigateTab('products'),
    },
    {
      label: 'Low Stock Alerts',
      value: String(stats.products.lowStock),
      sub: `${stats.categories.total} active categories`,
      highlight: stats.products.lowStock > 0,
      onClick: () => onNavigateTab('inventory'),
    },
  ];

  return (
    <div className="space-y-8">
      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={card.onClick}
            className="text-left bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-5 hover:border-[#141413] dark:hover:border-[#F2F0EC] transition-colors flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#6B645A] dark:text-[#9C968E]">
                {card.label}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#8E8880]" />
            </div>
            <p
              className={`font-editorial text-3xl mt-3 tabular-nums ${
                card.highlight ? 'text-[#A16207] dark:text-[#FCD34D]' : ''
              }`}
            >
              {card.value}
            </p>
            <p className="text-xs text-[#6B645A] dark:text-[#9C968E] mt-1.5 tabular-nums">
              {card.sub}
            </p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-day sales bar chart */}
        <section className="lg:col-span-7 bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6">
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <h2 className="font-editorial text-xl">7-Day Sales Overview</h2>
              <p className="text-xs text-[#6B645A] dark:text-[#9C968E] mt-0.5">
                Active (non-cancelled) order revenue in {settings.currencyCode}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#6B645A] dark:text-[#9C968E]">
              Peak {formatBDT(maxRevenue, settings.currencySymbol)}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-52 pt-4">
            {stats.sales.dailySeries.map((day) => {
              const heightPct = day.revenue > 0 ? Math.max(8, Math.round((day.revenue / maxRevenue) * 100)) : 2;
              return (
                <div key={day.date} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-mono tabular-nums text-[#6B645A] dark:text-[#9C968E] hidden sm:block">
                    {day.orders > 0 ? `${day.orders} ord` : ''}
                  </span>
                  <div
                    title={`${day.label}: ${formatBDT(day.revenue, settings.currencySymbol)} (${day.orders} orders)`}
                    className={`w-full transition-all duration-300 ${
                      day.revenue > 0
                        ? 'bg-[#141413] dark:bg-[#F2F0EC]'
                        : 'bg-[#E5E0D7] dark:bg-[#292825]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[10px] text-[#6B645A] dark:text-[#9C968E] whitespace-nowrap">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Low stock watch */}
        <section className="lg:col-span-5 bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-editorial text-xl">Low Stock Items</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] hover:text-[#141413] dark:hover:text-[#F2F0EC]"
            >
              Manage Stock
            </button>
          </div>
          {stats.lowStockItems.length === 0 ? (
            <p className="text-sm text-[#6B645A] dark:text-[#9C968E] py-10 text-center">
              All active SKUs are above the 5-unit alert threshold.
            </p>
          ) : (
            <ul className="divide-y divide-[#EFECE6] dark:divide-[#292825]">
              {stats.lowStockItems.map((item) => (
                <li key={item.id} className="py-3 flex items-center gap-3">
                  <div className="w-10 h-12 bg-[#EFECE6] dark:bg-[#232220] shrink-0 overflow-hidden">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <p className="text-[11px] font-mono text-[#6B645A] dark:text-[#9C968E]">
                      {item.sku}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium tabular-nums shrink-0 ${
                      item.stockQuantity === 0
                        ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                        : 'text-[#A16207] dark:text-[#FCD34D]'
                    }`}
                  >
                    {item.stockQuantity} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent orders table */}
      <section className="bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E3DFD8] dark:border-[#292825] flex items-center justify-between">
          <h2 className="font-editorial text-xl">Recent Orders</h2>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] hover:text-[#141413] dark:hover:text-[#F2F0EC]"
          >
            View All
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] border-b border-[#E3DFD8] dark:border-[#292825]">
                <th className="text-left px-6 py-3 font-medium">Order</th>
                <th className="text-left px-6 py-3 font-medium">Customer</th>
                <th className="text-left px-6 py-3 font-medium">City</th>
                <th className="text-left px-6 py-3 font-medium">Status</th>
                <th className="text-right px-6 py-3 font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6] dark:divide-[#292825]">
              {stats.recentOrders.map((o) => (
                <tr key={o.id} className="hover:bg-[#F7F6F3] dark:hover:bg-[#1F1E1C]">
                  <td className="px-6 py-3 font-mono text-xs">{o.orderNumber}</td>
                  <td className="px-6 py-3">{o.customerName}</td>
                  <td className="px-6 py-3 text-[#6B645A] dark:text-[#9C968E]">{o.city}</td>
                  <td className="px-6 py-3 capitalize text-xs font-medium">{o.orderStatus}</td>
                  <td className="px-6 py-3 text-right tabular-nums font-medium">
                    {formatBDT(o.total, settings.currencySymbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
