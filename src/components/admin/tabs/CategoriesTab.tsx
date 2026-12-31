import { useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import type { Category } from '../../../types/store';
import { SafeImage } from '../../ui/SafeImage';

interface CategoriesTabProps {
  categories: Category[];
  onRefresh: () => Promise<void>;
  showToast: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

export function CategoriesTab({ categories, onRefresh, showToast }: CategoriesTabProps) {
  const [editing, setEditing] = useState<{
    id?: string;
    name: string;
    slug: string;
    description: string;
    imageUrl: string;
  } | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiRequest<{ url: string }>('/api/v1/uploads', {
      method: 'POST',
      body: fd,
    });
    setUploading(false);
    if (res.success && res.data && editing) {
      setEditing({ ...editing, imageUrl: res.data.url });
      showToast('Category image uploaded.', 'success');
    } else {
      showToast(res.message || 'Upload failed.', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const url = editing.id ? `/api/v1/categories/${editing.id}` : '/api/v1/categories';
    const method = editing.id ? 'PUT' : 'POST';
    const res = await apiRequest(url, {
      method,
      body: JSON.stringify({
        name: editing.name.trim(),
        slug: editing.slug.trim() || undefined,
        description: editing.description.trim(),
        imageUrl: editing.imageUrl.trim(),
      }),
    });
    if (res.success) {
      showToast(res.message || 'Category saved.', 'success');
      setEditing(null);
      await onRefresh();
    } else {
      showToast(res.message || 'Could not save category.', 'error');
    }
  };

  const handleDelete = async (cat: Category) => {
    const res = await apiRequest(`/api/v1/categories/${cat.id}`, { method: 'DELETE' });
    if (res.success) {
      showToast(`Deleted ${cat.name}.`, 'success');
      await onRefresh();
    } else {
      showToast(res.message || 'Cannot delete category.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#5F5A52] dark:text-[#A8A29A] tabular-nums">
          {categories.length} categories configured
        </p>
        <button
          type="button"
          onClick={() => setEditing({ name: '', slug: '', description: '', imageUrl: '' })}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.12em]"
        >
          <Plus className="w-4 h-4" />
          <span>New Category</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/3] bg-[#EFECE6] dark:bg-[#232220] overflow-hidden">
              <SafeImage
                src={cat.imageUrl}
                alt={cat.name}
                fallbackLabel={cat.name}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <p className="font-editorial text-xl">{cat.name}</p>
                <p className="text-[11px] font-mono text-[#6B645A] dark:text-[#9C968E] mt-0.5">
                  /{cat.slug} · {cat.productCount ?? 0} products
                </p>
                <p className="text-xs text-[#5F5A52] dark:text-[#A8A29A] mt-2 line-clamp-2">
                  {cat.description}
                </p>
              </div>
              <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#EFECE6] dark:border-[#292825]">
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      id: cat.id,
                      name: cat.name,
                      slug: cat.slug,
                      description: cat.description,
                      imageUrl: cat.imageUrl,
                    })
                  }
                  aria-label={`Edit ${cat.name}`}
                  className="p-1.5 border border-[#D4CFC7] dark:border-[#34322E]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  aria-label={`Delete ${cat.name}`}
                  className="p-1.5 border border-[#D4CFC7] dark:border-[#34322E] hover:text-[#B91C1C]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => setEditing(null)} />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-md bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E3DFD8] dark:border-[#292825]">
              <h2 className="font-editorial text-2xl">
                {editing.id ? 'Edit Category' : 'New Category'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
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
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Slug (optional)</span>
              <input
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="auto-generated"
                className="w-full px-3 py-2 text-sm font-mono bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Description</span>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
              />
            </label>
            <div className="space-y-2">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Cover Image</span>
              <div className="flex items-center gap-3">
                <input
                  value={editing.imageUrl}
                  onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                  placeholder="/uploads/..."
                  className="flex-1 px-3 py-2 text-xs bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
                />
                <label className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-[#CFC9BF] cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? '…' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E3DFD8] dark:border-[#292825]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs uppercase tracking-[0.1em] border border-[#D4CFC7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.1em]"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
