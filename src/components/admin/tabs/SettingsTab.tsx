import { useEffect, useState } from 'react';
import { apiRequest } from '../../../lib/api';
import type { StoreSettings } from '../../../types/store';

interface SettingsTabProps {
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
  showToast: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

export function SettingsTab({ settings, onRefresh, showToast }: SettingsTabProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await apiRequest<StoreSettings>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        storeName: form.storeName,
        tagline: form.tagline,
        logoText: form.logoText,
        announcementText: form.announcementText,
        email: form.email,
        phone: form.phone,
        address: form.address,
        facebookUrl: form.facebookUrl,
        instagramUrl: form.instagramUrl,
        whatsappUrl: form.whatsappUrl,
        currencyCode: form.currencyCode,
        currencySymbol: form.currencySymbol,
        deliveryFeeDhaka: Number(form.deliveryFeeDhaka),
        deliveryFeeOutside: Number(form.deliveryFeeOutside),
        freeDeliveryThreshold: Number(form.freeDeliveryThreshold),
      }),
    });
    setSaving(false);
    if (res.success) {
      showToast('Store settings saved and live.', 'success');
      await onRefresh();
    } else {
      showToast(res.message || 'Could not save settings.', 'error');
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-3xl bg-white dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6 md:p-8 space-y-6"
    >
      <div>
        <h2 className="font-editorial text-2xl">Store Identity &amp; Commerce</h2>
        <p className="text-xs text-[#6B645A] dark:text-[#9C968E] mt-1">
          Updates reflect immediately across the public storefront header, footer, and checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Store Name</span>
          <input
            required
            value={form.storeName}
            onChange={(e) => setForm({ ...form, storeName: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Header Logo Wordmark</span>
          <input
            required
            value={form.logoText}
            onChange={(e) => setForm({ ...form, logoText: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Tagline</span>
          <input
            value={form.tagline}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Announcement Bar</span>
          <input
            value={form.announcementText}
            onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Contact Email</span>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Phone</span>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Studio Address</span>
          <input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Facebook Page URL</span>
          <input
            value={form.facebookUrl}
            onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Currency Code</span>
          <input
            value={form.currencyCode}
            onChange={(e) => setForm({ ...form, currencyCode: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Currency Symbol</span>
          <input
            value={form.currencySymbol}
            onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
            className="w-full px-3 py-2 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Dhaka Delivery (৳)</span>
          <input
            type="number"
            min={0}
            value={form.deliveryFeeDhaka}
            onChange={(e) => setForm({ ...form, deliveryFeeDhaka: Number(e.target.value) })}
            className="w-full px-3 py-2 text-sm tabular-nums bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Outside Dhaka (৳)</span>
          <input
            type="number"
            min={0}
            value={form.deliveryFeeOutside}
            onChange={(e) => setForm({ ...form, deliveryFeeOutside: Number(e.target.value) })}
            className="w-full px-3 py-2 text-sm tabular-nums bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#6B645A]">Free Delivery Threshold (৳)</span>
          <input
            type="number"
            min={0}
            value={form.freeDeliveryThreshold}
            onChange={(e) => setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })}
            className="w-full px-3 py-2 text-sm tabular-nums bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E]"
          />
        </label>
      </div>

      <div className="pt-4 border-t border-[#E3DFD8] dark:border-[#292825] flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-7 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.14em] disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
