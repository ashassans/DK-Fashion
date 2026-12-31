import { useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { formatBDT } from '../../../lib/pricing';
import type { Category, Product, ProductStatus, StoreSettings } from '../../../types/store';
import { SafeImage } from '../../ui/SafeImage';

interface ProductsTabProps {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
  showToast: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

interface ProductFormState {
  id?: string;
  name: string;
  sku: string;
  categoryId: string;
  regularPrice: string;
  salePrice: string;
  stockQuantity: string;
  status: ProductStatus;
  isFeatured: boolean;
  collectionTag: 'new_arrival' | 'trending' | 'best_seller' | 'standard';
  sizesText: string;
  colorsText: string;
  shortDescription: string;
  description: string;
  images: Array<{ url: string; publicId: string; altText: string }>;
}

const EMPTY_FORM = (defaultCatId: string): ProductFormState => ({
  name: '',
  sku: '',
  categoryId: defaultCatId,
  regularPrice: '',
  salePrice: '',
  stockQuantity: '10',
  status: 'draft',
  isFeatured: false,
  collectionTag: 'new_arrival',
  sizesText: 'S, M, L, XL',
  colorsText: 'Sand, Charcoal',
  shortDescription: '',
  description: '',
  images: [],
});

export function ProductsTab({
  products,
  categories,
  settings,
  onRefresh,
  showToast,
}: ProductsTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all');
  const [editing, setEditing] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = products.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.categoryName ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openEdit = (p: Product) => {
    setFormError(null);
    setEditing({
      id: p.id,
      name: p.name,
      sku: p.sku,
      categoryId: p.categoryId,
      regularPrice: String(p.regularPrice),
      salePrice: p.salePrice !== null ? String(p.salePrice) : '',
      stockQuantity: String(p.stockQuantity),
      status: p.status,
      isFeatured: p.isFeatured,
      collectionTag: p.collectionTag,
      sizesText: p.sizes.join(', '),
      colorsText: p.colors.join(', '),
      shortDescription: p.shortDescription,
      description: p.description,
      images: p.images.map((i) => ({
        url: i.imageUrl,
        publicId: i.publicId,
        altText: i.altText,
      })),
    });
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiRequest<{ url: string; public_id: string }>('/api/v1/uploads', {
      method: 'POST',
      body: fd,
    });
    setUploading(false);
    if (res.success && res.data && editing) {
      setEditing({
        ...editing,
        images: [
          ...editing.images,
          { url: res.data.url, publicId: res.data.public_id, altText: editing.name || file.name },
        ],
      });
      showToast('Image uploaded successfully.', 'success');
    } else {
      showToast(res.message || 'Image upload failed.', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);
    setSaving(true);

    const payload = {
      name: editing.name.trim(),
      sku: editing.sku.trim(),
      category_id: editing.categoryId,
      regular_price: Number(editing.regularPrice),
      sale_price: editing.salePrice.trim() ? Number(editing.salePrice) : null,
      stock_quantity: Number(editing.stockQuantity),
      status: editing.status,
      is_featured: editing.isFeatured,
      collectionTag: editing.collectionTag,
      sizes: editing.sizesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      colors: editing.colorsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      short_description: editing.shortDescription.trim(),
      description: editing.description.trim(),
      images: editing.images.map((img, idx) => ({
        url: img.url,
        public_id: img.publicId,
        alt_text: img.altText || editing.name,
        sortOrder: idx,
      })),
    };

    const url = editing.id ? `/api/v1/products/${editing.id}` : '/api/v1/products';
    const method = editing.id ? 'PUT' : 'POST';
    const res = await apiRequest(url, {
      method,
      body: JSON.stringify(payload),
    });

    setSaving(false);
    if (res.success) {
      showToast(res.message || 'Product saved.', 'success');
      setEditing(null);
      await onRefresh();
    } else {
      const detail = res.errors?.map((er) => `${er.field}: ${er.message}`).join(' · ');
      setFormError(detail || res.message || 'Failed to save product.');
    }
  };

  const toggleStatus = async (p: Product) => {
    const next: ProductStatus = p.status === 'published' ? 'draft' : 'published';
    const res = await apiRequest(`/api/v1/products/${p.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    if (res.success) {
      showToast(`${p.sku} marked ${next}.`, 'success');
      await onRefresh();
    } else {
      showToast(res.message || 'Status update failed.', 'error');
    }
  };

  const handleDelete = async (p: Product) => {
    const res = await apiRequest(`/api/v1/products/${p.id}`, { method: 'DELETE' });
    if (res.success) {
      showToast(res.message || 'Product removed.', 'success');
      await onRefresh();
    } else {
      showToast(res.message || 'Could not remove product.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7A746A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or SKU…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            aria-label="Filter by product status"
            className="px-3 py-2 text-xs uppercase tracking-[0.08em] bg-white dark:bg-[#171715] border border-[#D4CFC7] dark:border-[#34322E]"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setEditing(EMPTY_FORM(categories[0]?.id || ''));
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Product</span>
        </button>
      </div>

      <div className="bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] border-b border-[#E3DFD8] dark:border-[#292825]">
              <th className="text-left px-5 py-3 font-medium">Product</th>
              <th className="text-left px-4 py-3 font-medium">SKU</th>
              <th className="text-left px-4 py-3 font-medium">Category</th>
              <th className="text-right px-4 py-3 font-medium">Price</th>
              <th className="text-right px-4 py-3 font-medium">Stock</th>
              <th className="text-left px-4 py-3 font-medium">Status</th>
              <th className="text-right px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6] dark:divide-[#292825]">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#F7F6F3] dark:hover:bg-[#1F1E1C]">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-12 bg-[#EFECE6] dark:bg-[#232220] shrink-0 overflow-hidden">
                      <SafeImage
                        src={p.images[0]?.imageUrl}
                        alt={p.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate max-w-[220px]">{p.name}</p>
                      <p className="text-[11px] text-[#6B645A] dark:text-[#9C968E]">
                        {p.isFeatured ? 'Featured · ' : ''}
                        {p.sizes.length} sizes · {p.colors.length} colors
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                <td className="px-4 py-3 text-xs text-[#5F5A52] dark:text-[#A8A29A]">{p.categoryName}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {p.salePrice ? (
                    <div>
                      <span className="font-medium">{formatBDT(p.salePrice, settings.currencySymbol)}</span>
                      <span className="block text-[11px] text-[#8E8880] line-through">
                        {formatBDT(p.regularPrice, settings.currencySymbol)}
                      </span>
                    </div>
                  ) : (
                    formatBDT(p.regularPrice, settings.currencySymbol)
                  )}
                </td>
                <td
                  className={`px-4 py-3 text-right tabular-nums font-medium ${
                    p.stockQuantity <= 5 ? 'text-[#A16207] dark:text-[#FCD34D]' : ''
                  }`}
                >
                  {p.stockQuantity}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleStatus(p)}
                    className={`text-xs capitalize underline underline-offset-4 ${
                      p.status === 'published'
                        ? 'text-[#1F5E3B] dark:text-[#86EFAC]'
                        : p.status === 'archived'
                        ? 'text-[#8E8880]'
                        : 'text-[#A16207] dark:text-[#FCD34D]'
                    }`}
                  >
                    {p.status}
                  </button>
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="p-1.5 border border-[#D4CFC7] dark:border-[#34322E] hover:bg-[#EFECE6] dark:hover:bg-[#232220]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      aria-label={`Delete or archive ${p.name}`}
                      className="p-1.5 border border-[#D4CFC7] dark:border-[#34322E] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => setEditing(null)} />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6 md:p-8 space-y-5"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E3DFD8] dark:border-[#292825]">
              <h2 className="font-editorial text-2xl">
                {editing.id ? 'Edit Product' : 'Create Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                className="p-1.5 hover:opacity-65"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 text-xs border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2B1414] text-[#991B1B] dark:text-[#FCA5A5]">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Name *</span>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">SKU *</span>
                <input
                  required
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                  placeholder="MK-OT-010"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Category *</span>
                <select
                  required
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Status</span>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as ProductStatus })}
                  className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Regular Price (৳) *</span>
                <input
                  required
                  type="number"
                  min={1}
                  value={editing.regularPrice}
                  onChange={(e) => setEditing({ ...editing, regularPrice: e.target.value })}
                  className="w-full px-3 py-2 text-sm tabular-nums bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Sale Price (৳)</span>
                <input
                  type="number"
                  min={1}
                  value={editing.salePrice}
                  onChange={(e) => setEditing({ ...editing, salePrice: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm tabular-nums bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Stock Quantity *</span>
                <input
                  required
                  type="number"
                  min={0}
                  value={editing.stockQuantity}
                  onChange={(e) => setEditing({ ...editing, stockQuantity: e.target.value })}
                  className="w-full px-3 py-2 text-sm tabular-nums bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Collection Tag</span>
                <select
                  value={editing.collectionTag}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      collectionTag: e.target.value as ProductFormState['collectionTag'],
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                >
                  <option value="new_arrival">New Arrival</option>
                  <option value="trending">Trending</option>
                  <option value="best_seller">Best Seller</option>
                  <option value="standard">Standard</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Sizes (comma separated)</span>
                <input
                  value={editing.sizesText}
                  onChange={(e) => setEditing({ ...editing, sizesText: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Colors (comma separated)</span>
                <input
                  value={editing.colorsText}
                  onChange={(e) => setEditing({ ...editing, colorsText: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.isFeatured}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
              />
              <span>Feature on storefront editorial highlights</span>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Short Description</span>
              <input
                value={editing.shortDescription}
                onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Full Description *</span>
              <textarea
                rows={4}
                required
                minLength={5}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
              />
            </label>

            {/* Images uploader */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">
                  Images ({editing.images.length})
                </span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[#CFC9BF] dark:border-[#34322E] cursor-pointer hover:bg-[#EFECE6] dark:hover:bg-[#232220]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading…' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFileUpload(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              {editing.images.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {editing.images.map((img, idx) => (
                    <div key={`${img.url}-${idx}`} className="relative w-20 h-24 border border-[#D4CFC7] dark:border-[#34322E]">
                      <SafeImage src={img.url} alt={img.altText} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            images: editing.images.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="Remove image"
                        className="absolute -top-2 -right-2 bg-[#141413] text-white p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-[#E3DFD8] dark:border-[#292825]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 text-xs uppercase tracking-[0.12em] border border-[#D4CFC7] dark:border-[#34322E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em] disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
