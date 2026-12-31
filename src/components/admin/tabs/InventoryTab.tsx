import { useMemo, useState } from 'react';
import { apiRequest } from '../../../lib/api';
import type { Product } from '../../../types/store';

interface InventoryTabProps {
  products: Product[];
  onRefresh: () => Promise<void>;
  showToast: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

export function InventoryTab({ products, onRefresh, showToast }: InventoryTabProps) {
  const [lowOnly, setLowOnly] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const flattened = products.flatMap((p) =>
      p.variants.map((v) => ({
        variantId: v.id,
        productName: p.name,
        size: v.size,
        color: v.color,
        sku: v.sku,
        stockQuantity: v.stockQuantity,
        productStock: p.stockQuantity,
      })),
    );
    return lowOnly ? flattened.filter((r) => r.stockQuantity <= 3) : flattened;
  }, [products, lowOnly]);

  const saveVariantStock = async (variantId: string, currentVal: number) => {
    const raw = drafts[variantId];
    const next = raw !== undefined ? Number(raw) : currentVal;
    if (!Number.isInteger(next) || next < 0) {
      showToast('Enter a valid non-negative integer.', 'error');
      return;
    }
    setSavingId(variantId);
    const res = await apiRequest(`/api/admin/inventory/${variantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ stockQuantity: next }),
    });
    setSavingId(null);
    if (res.success) {
      showToast('Variant stock updated.', 'success');
      setDrafts((prev) => {
        const nextMap = { ...prev };
        delete nextMap[variantId];
        return nextMap;
      });
      await onRefresh();
    } else {
      showToast(res.message || 'Stock update failed.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#5F5A52] dark:text-[#A8A29A] tabular-nums">
          {rows.length} variant SKUs displayed
        </p>
        <label className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.08em] cursor-pointer">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
          />
          <span>Low stock only (≤ 3)</span>
        </label>
      </div>

      <div className="bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] border-b border-[#E3DFD8] dark:border-[#292825]">
              <th className="text-left px-5 py-3 font-medium">Product</th>
              <th className="text-left px-4 py-3 font-medium">Variant</th>
              <th className="text-left px-4 py-3 font-medium">SKU</th>
              <th className="text-right px-4 py-3 font-medium">Qty</th>
              <th className="text-right px-5 py-3 font-medium">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6] dark:divide-[#292825]">
            {rows.map((row) => {
              const val = drafts[row.variantId] ?? String(row.stockQuantity);
              return (
                <tr key={row.variantId} className="hover:bg-[#F7F6F3] dark:hover:bg-[#1F1E1C]">
                  <td className="px-5 py-2.5 font-medium">{row.productName}</td>
                  <td className="px-4 py-2.5 text-xs text-[#5F5A52] dark:text-[#A8A29A]">
                    {row.size} · {row.color}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs">{row.sku}</td>
                  <td className="px-4 py-2.5 text-right">
                    <input
                      type="number"
                      min={0}
                      value={val}
                      aria-label={`Stock for ${row.sku}`}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [row.variantId]: e.target.value }))
                      }
                      className={`w-20 px-2.5 py-1 text-right text-sm tabular-nums bg-[#F7F6F3] dark:bg-[#0F0F0E] border ${
                        row.stockQuantity <= 2
                          ? 'border-[#A16207] text-[#A16207] dark:text-[#FCD34D]'
                          : 'border-[#D4CFC7] dark:border-[#34322E]'
                      }`}
                    />
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <button
                      type="button"
                      disabled={savingId === row.variantId}
                      onClick={() => void saveVariantStock(row.variantId, row.stockQuantity)}
                      className="px-3 py-1 text-[11px] uppercase tracking-[0.1em] border border-[#141413] dark:border-[#F2F0EC] hover:bg-[#141413] hover:text-[#F7F6F3] dark:hover:bg-[#F2F0EC] dark:hover:text-[#0F0F0E] transition-colors disabled:opacity-45"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
