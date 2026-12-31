import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { SafeImage } from '../ui/SafeImage';

export function AboutView() {
  const { settings } = useStore();
  return (
    <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-12 md:py-20 space-y-14">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
        <div className="md:col-span-6 space-y-5">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
            About the House
          </p>
          <h1 className="font-editorial text-4xl md:text-5xl leading-[1.05]">
            Quiet architectural silhouettes made for everyday motion.
          </h1>
          <p className="text-[15px] leading-relaxed text-[#4E4942] dark:text-[#BDB7AE]">
            {settings.storeName} is a demonstration fashion storefront pairing minimalist tailoring with heavyweight streetwear fabrics. Every release is priced transparently in Bangladeshi Taka (৳) and backed by a clean, modular catalog and REST API designed for external automation workflows.
          </p>
          <p className="text-[15px] leading-relaxed text-[#4E4942] dark:text-[#BDB7AE]">
            Store identity, product imagery, categories, inventory counts, and social channels can all be managed live from the protected Admin Console without touching code.
          </p>
        </div>
        <div className="md:col-span-6 aspect-[4/3] border border-[#E3DFD8] dark:border-[#292825] overflow-hidden bg-[#EFECE6]">
          <SafeImage
            src="/src/assets/images/hero_campaign_main_1798719703363.jpg"
            alt="Maison Kala studio campaign"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-10 border-t border-[#E3DFD8] dark:border-[#292825]">
        <div>
          <p className="font-editorial text-3xl tabular-nums">480 gsm</p>
          <p className="text-xs uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] mt-1">
            Signature Cotton Fleece
          </p>
          <p className="text-sm text-[#5A554D] dark:text-[#A8A29A] mt-2">
            Pre-shrunk organic cotton knitted for structured boxy drape season after season.
          </p>
        </div>
        <div>
          <p className="font-editorial text-3xl">Small Batch</p>
          <p className="text-xs uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] mt-1">
            Numbered Drops
          </p>
          <p className="text-sm text-[#5A554D] dark:text-[#A8A29A] mt-2">
            Focused seasonal quantities managed via real-time variant inventory tracking.
          </p>
        </div>
        <div>
          <p className="font-editorial text-3xl">BDT Ready</p>
          <p className="text-xs uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] mt-1">
            Dhaka &amp; Nationwide
          </p>
          <p className="text-sm text-[#5A554D] dark:text-[#A8A29A] mt-2">
            Configured with Dhaka/outside delivery rates, free delivery thresholds, and promo codes.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactView() {
  const { settings, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await apiRequest('/api/store/contact', {
      method: 'POST',
      body: JSON.stringify({ name, email, subject, message }),
    });
    setSubmitting(false);
    if (res.success) {
      showToast(res.message || 'Message received.', 'success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } else {
      showToast(res.message || 'Please check your message fields.', 'error');
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 md:px-8 py-12 md:py-20 grid grid-cols-1 md:grid-cols-12 gap-12">
      <div className="md:col-span-5 space-y-5">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
          Studio Contact
        </p>
        <h1 className="font-editorial text-4xl">Get in Touch</h1>
        <p className="text-sm text-[#5A554D] dark:text-[#A8A29A] leading-relaxed">
          Questions about sizing, wholesale demo inquiries, or store customization? Send us a note or connect directly via Facebook.
        </p>
        <div className="pt-4 space-y-3 text-sm border-t border-[#E3DFD8] dark:border-[#292825]">
          <p><span className="text-[#6B645A] dark:text-[#9C968E]">Email:</span> {settings.email}</p>
          <p className="tabular-nums"><span className="text-[#6B645A] dark:text-[#9C968E]">Phone:</span> {settings.phone}</p>
          <p><span className="text-[#6B645A] dark:text-[#9C968E]">Studio:</span> {settings.address}</p>
          {settings.facebookUrl && (
            <a
              href={settings.facebookUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 pt-2 underline underline-offset-4 hover:opacity-70"
            >
              <span>Visit Facebook Page</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="md:col-span-7 space-y-4 bg-[#F2F0EC] dark:bg-[#171715] border border-[#E3DFD8] dark:border-[#292825] p-6 md:p-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
            />
          </label>
        </div>
        <label className="block space-y-1.5">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">Subject</span>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#5F5A52] dark:text-[#A8A29A]">Message</span>
          <textarea
            rows={5}
            required
            minLength={10}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0F0F0E] border border-[#D4CFC7] dark:border-[#34322E] outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="px-7 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-xs uppercase tracking-[0.14em] disabled:opacity-50"
        >
          {submitting ? 'Sending…' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}

export function LegalView({ type }: { type: 'privacy' | 'terms' }) {
  const { settings } = useStore();
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-12 md:py-20 space-y-6">
      <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
        Legal · Demo Storefront
      </p>
      <h1 className="font-editorial text-4xl">
        {type === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
      </h1>
      <div className="space-y-4 text-[15px] leading-relaxed text-[#4C4841] dark:text-[#C5BFB6]">
        {type === 'privacy' ? (
          <>
            <p>
              {settings.storeName} operates as a demonstration e-commerce storefront. Contact details entered during demo checkout or contact forms are stored only to showcase order management inside the protected admin dashboard.
            </p>
            <p>
              Shopping bag contents and light/dark theme preferences are saved locally in your browser. Administrative sessions use HttpOnly, SameSite=None cookies. External API automation tokens are stored exclusively as SHA-256 cryptographic hashes.
            </p>
            <p>
              Do not enter sensitive real payment card numbers or personal national identifiers on this demo environment.
            </p>
          </>
        ) : (
          <>
            <p>
              All product listings, prices in BDT (৳), promotional codes, and payment options (Cash on Delivery, Demo bKash, Demo Card) shown on {settings.storeName} are for demonstration purposes only.
            </p>
            <p>
              No real financial transactions occur and no physical merchandise is dispatched from demo orders placed on this site. Admin access is restricted solely to authorized store administrators.
            </p>
            <p>
              For integration questions regarding the external REST API (`/api/v1`), consult the documentation available inside the Admin Console.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
