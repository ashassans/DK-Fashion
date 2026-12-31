import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiRequest } from '../../lib/api';
import { formatBDT } from '../../lib/pricing';
import { navigate } from '../../lib/router';
import { SafeImage } from '../ui/SafeImage';
import { ProductCard } from './ProductCard';

const HERO_SLIDES = [
  {
    id: '01',
    tag: 'Drop 01 / Edit',
    title: 'THE NEW\nFORM',
    season: 'Winter / Spring Collection 2026',
    copy: 'A study in fluid silhouettes, tactile heavyweight fleece, and modular tailoring.',
    primaryLabel: 'Explore Collection',
    primaryHref: '/shop',
    secondaryLabel: 'Shop Outerwear',
    secondaryHref: '/category/outerwear',
    mainImage: '/src/assets/images/hero_campaign_main_1798719703363.jpg',
    topRightImage: '/src/assets/images/hero_detail_coat_1798719702784.jpg',
    bottomRightImage: '/src/assets/images/hero_knit_editorial_1798719703098.jpg',
    insetImage: '/src/assets/images/product_trench_studio_1798719704613.jpg',
  },
  {
    id: '02',
    tag: 'Drop 02 / Knit',
    title: 'TACTILE\nLAYERS',
    season: 'Heavyweight Rib & Gabardine',
    copy: 'Breathable cotton-merino knits paired with deconstructed gabardine outerwear for urban movement.',
    primaryLabel: 'Shop Knitwear',
    primaryHref: '/category/knitwear',
    secondaryLabel: 'View All Releases',
    secondaryHref: '/shop',
    mainImage: '/src/assets/images/hero_knit_editorial_1798719703098.jpg',
    topRightImage: '/src/assets/images/product_knit_studio_1798719704503.jpg',
    bottomRightImage: '/src/assets/images/product_hoodie_studio_1798719702871.jpg',
    insetImage: '/src/assets/images/hero_detail_coat_1798719702784.jpg',
  },
  {
    id: '03',
    tag: 'Drop 03 / Core',
    title: 'QUIET\nVOLUME',
    season: '480gsm Streetwear Essentials',
    copy: 'Structured boxy fleece and double-pleated suiting engineered to anchor the everyday wardrobe.',
    primaryLabel: 'Shop Heavy Fleece',
    primaryHref: '/category/heavy-fleece',
    secondaryLabel: 'Explore Tailoring',
    secondaryHref: '/category/tailoring',
    mainImage: '/src/assets/images/product_trench_studio_1798719704613.jpg',
    topRightImage: '/src/assets/images/product_hoodie_studio_1798719702871.jpg',
    bottomRightImage: '/src/assets/images/hero_campaign_main_1798719703363.jpg',
    insetImage: '/src/assets/images/product_knit_studio_1798719704503.jpg',
  },
];

type TabKey = 'new_arrival' | 'trending' | 'best_seller' | 'all';

export function HomeView() {
  const { settings, products, categories, loading, showToast } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<TabKey>('new_arrival');
  const [silhouetteIdx, setSilhouetteIdx] = useState(0);
  const [email, setEmail] = useState('');
  const [submittingEmail, setSubmittingEmail] = useState(false);

  const slide = HERO_SLIDES[slideIdx] ?? HERO_SLIDES[0]!;

  const displayedProducts = useMemo(() => {
    if (activeTab === 'all') return products.slice(0, 8);
    const filtered = products.filter((p) => p.collectionTag === activeTab);
    return filtered.length > 0 ? filtered.slice(0, 8) : products.slice(0, 4);
  }, [products, activeTab]);

  const silhouetteHighlights = useMemo(
    () => [
      {
        title: 'The Sculptural Silhouette',
        price: 12900,
        slug: 'belted-camel-atelier-coat',
        image: '/src/assets/images/hero_knit_editorial_1798719703098.jpg',
      },
      {
        title: 'Modular Linen Drape',
        price: 7450,
        slug: 'modular-raw-linen-oversized-blazer',
        image: '/src/assets/images/hero_campaign_main_1798719703363.jpg',
      },
      {
        title: 'Structured Core Fleece',
        price: 3950,
        slug: '480gsm-boxy-slate-hoodie',
        image: '/src/assets/images/product_hoodie_studio_1798719702871.jpg',
      },
    ],
    [],
  );

  const currentSilhouette = silhouetteHighlights[silhouetteIdx] ?? silhouetteHighlights[0]!;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmittingEmail(true);
    const res = await apiRequest('/api/store/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim() }),
    });
    setSubmittingEmail(false);
    if (res.success) {
      showToast(res.message || 'Subscribed to private drop alerts.', 'success');
      setEmail('');
    } else {
      showToast(res.message || 'Please enter a valid email address.', 'error');
    }
  };

  return (
    <div className="bg-[#F7F6F3] dark:bg-[#0F0F0E] text-[#141413] dark:text-[#F2F0EC]">
      {/* 1. EDITORIAL SPLIT HERO — matches desktop & mobile reference */}
      <section className="border-b border-[#E3DFD8] dark:border-[#292825] overflow-hidden">
        {/* Desktop layout */}
        <div className="hidden lg:grid lg:grid-cols-12 max-w-[1440px] mx-auto h-[520px] xl:h-[560px] items-stretch">
          <div className="lg:col-span-5 xl:col-span-5 px-8 xl:px-14 py-10 flex flex-col justify-center relative bg-[#F7F6F3] dark:bg-[#0F0F0E]">
            <div className="max-w-md animate-soft-fade" key={slide.id}>
              <h1 className="font-editorial font-bold text-[clamp(3.1rem,4.8vw,4.6rem)] leading-[0.95] tracking-[-0.02em] whitespace-pre-line text-[#141413] dark:text-[#F2F0EC]">
                {slide.title}
              </h1>
              <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2A2825] dark:text-[#D9D4CB]">
                {slide.season}
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-[#57524A] dark:text-[#A8A29A] max-w-sm">
                {slide.copy}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(slide.primaryHref)}
                  className="inline-flex items-center gap-2.5 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] px-6 py-3.5 text-[11px] font-medium uppercase tracking-[0.14em] hover:opacity-85 transition-opacity whitespace-nowrap"
                >
                  <span>{slide.primaryLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(slide.secondaryHref)}
                  className="inline-flex items-center justify-center border border-[#C7C1B7] dark:border-[#3A3834] text-[#141413] dark:text-[#F2F0EC] px-6 py-3.5 text-[11px] font-medium uppercase tracking-[0.14em] hover:bg-[#EFECE6] dark:hover:bg-[#1C1B19] transition-colors whitespace-nowrap"
                >
                  {slide.secondaryLabel}
                </button>
              </div>
            </div>

            {/* Subtle inset editorial portrait bridging the split */}
            <div className="hidden xl:block absolute right-0 bottom-9 translate-x-[40%] z-20 w-[122px] h-[156px] border-2 border-[#F7F6F3] dark:border-[#0F0F0E] shadow-xl overflow-hidden bg-[#EFECE6]">
              <SafeImage
                src={slide.insetImage}
                alt="Featured editorial silhouette detail"
                loading="eager"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>

          {/* Right multi-panel editorial collage */}
          <div className="lg:col-span-7 xl:col-span-7 relative grid grid-cols-12 h-full min-h-0 bg-[#E8E3DA] dark:bg-[#191816]">
            <div className="col-span-8 relative overflow-hidden h-full min-h-0">
              <SafeImage
                src={slide.mainImage}
                alt={slide.season}
                loading="eager"
                className="w-full h-full object-cover object-top transition-all duration-500"
              />
              {/* Slide dots */}
              <div className="absolute bottom-5 left-12 xl:left-28 flex items-center gap-2 z-20">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`View editorial slide ${s.id}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-2 transition-all ${
                      idx === slideIdx
                        ? 'w-6 bg-white'
                        : 'w-2 bg-white/55 hover:bg-white/85'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="col-span-4 grid grid-rows-2 h-full min-h-0 border-l border-[#F7F6F3] dark:border-[#0F0F0E] relative">
              <div className="relative overflow-hidden min-h-0 border-b border-[#F7F6F3] dark:border-[#0F0F0E]">
                <SafeImage
                  src={slide.topRightImage}
                  alt="Editorial outerwear close-up"
                  loading="eager"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute top-4 right-4 flex items-center gap-1.5 text-[10px] tracking-[0.12em] uppercase">
                  <span className="bg-[#F7F6F3]/90 text-[#141413] px-2 py-1 tabular-nums">
                    {slide.id} / 03
                  </span>
                  <span className="bg-[#141413]/90 text-[#F7F6F3] px-2 py-1">
                    Runway Edit
                  </span>
                </div>
              </div>
              <div className="relative overflow-hidden min-h-0">
                <SafeImage
                  src={slide.bottomRightImage}
                  alt="Tactile knitwear detail"
                  loading="eager"
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>

            {/* Quiet dark editorial strip across lower mid right matching reference */}
            <div className="hidden xl:flex items-center gap-4 px-5 py-2 bg-[#141413]/80 backdrop-blur-xs text-[#F7F6F3] text-[10px] tracking-[0.14em] uppercase absolute right-0 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
              <span>Heavyweight Cotton</span>
              <span aria-hidden="true">·</span>
              <span>Modular Tailoring</span>
              <span aria-hidden="true">·</span>
              <span>Limited Release</span>
            </div>
          </div>
        </div>

        {/* Mobile Hero — full-bleed with left gradient scrim matching screenshot 2 */}
        <div className="lg:hidden relative min-h-[500px] sm:min-h-[540px] flex items-end overflow-hidden bg-[#E6E2DA] dark:bg-[#191816]">
          <SafeImage
            src={slide.mainImage}
            alt={slide.season}
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover object-[70%_15%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F7F6F3]/95 via-[#F7F6F3]/80 to-[#F7F6F3]/15 dark:from-[#0F0F0E]/95 dark:via-[#0F0F0E]/75 dark:to-transparent" />

          <div className="relative z-10 w-full px-5 pt-14 pb-10 flex flex-col justify-between min-h-[500px]">
            <div className="max-w-[260px] sm:max-w-sm">
              <h1 className="font-editorial font-bold text-[3rem] leading-[0.95] tracking-[-0.02em] whitespace-pre-line text-[#141413] dark:text-[#F2F0EC]">
                {slide.title}
              </h1>
              <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#2A2825] dark:text-[#E5E0D7]">
                {slide.season}
              </p>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#433F39] dark:text-[#C5BFB6]">
                {slide.copy}
              </p>
              <div className="mt-6 flex flex-col gap-2.5 max-w-[220px]">
                <button
                  type="button"
                  onClick={() => navigate(slide.primaryHref)}
                  className="inline-flex items-center justify-between gap-2 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] px-5 py-3 text-[11px] font-medium uppercase tracking-[0.12em]"
                >
                  <span>{slide.primaryLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(slide.secondaryHref)}
                  className="border border-[#141413]/40 dark:border-[#F2F0EC]/40 bg-[#F7F6F3]/70 dark:bg-[#141413]/70 px-5 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-center"
                >
                  {slide.secondaryLabel}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 pt-4">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Slide ${s.id}`}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2 transition-all ${
                    idx === slideIdx
                      ? 'w-5 bg-[#141413] dark:bg-[#F2F0EC]'
                      : 'w-2 bg-[#141413]/35 dark:bg-[#F2F0EC]/35'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED CATEGORIES & EDITORIAL BENTO — matches reference screenshots */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-12 md:py-16">
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6">
          <h2 className="font-sans text-[15px] md:text-[18px] font-semibold uppercase tracking-[0.06em] text-[#141413] dark:text-[#F2F0EC]">
            Featured Categories &amp; Editorial
          </h2>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2 text-[11px] md:text-[12px] uppercase tracking-[0.12em] text-[#524D45] dark:text-[#BDB7AE] hover:text-[#141413] dark:hover:text-[#F2F0EC] transition-colors whitespace-nowrap"
          >
            <span>View All Releases</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-12 border border-[#E3DFD8] dark:border-[#292825] bg-[#F2F0EC] dark:bg-[#171715]">
          {/* Left Curated Edit Card */}
          <button
            type="button"
            onClick={() => navigate('/category/outerwear')}
            className="col-span-1 lg:col-span-4 text-left relative overflow-hidden group border-b lg:border-b-0 border-r border-[#E3DFD8] dark:border-[#292825] min-h-[260px] lg:min-h-[300px] flex flex-col justify-between p-4 md:p-6 bg-[#F2F0EC] dark:bg-[#171715]"
          >
            <div className="lg:hidden absolute inset-0">
              <SafeImage
                src="/src/assets/images/hero_detail_coat_1798719702784.jpg"
                alt="The Deconstructed Trench"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#F7F6F3] via-[#F7F6F3]/40 to-transparent dark:from-[#0F0F0E] dark:via-[#0F0F0E]/50" />
            </div>

            <div className="hidden lg:grid lg:grid-cols-12 gap-4 items-center h-full">
              <div className="col-span-6 pr-2">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
                  Curated Edits
                </p>
                <p className="font-editorial text-2xl xl:text-[26px] leading-[1.1] mt-2">
                  The Deconstructed Trench
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.1em] text-[#524D45] dark:text-[#BDB7AE] group-hover:translate-x-1 transition-transform">
                  Explore <ArrowRight className="w-3 h-3" />
                </span>
              </div>
              <div className="col-span-6 h-[240px] overflow-hidden border border-[#E3DFD8] dark:border-[#292825]">
                <SafeImage
                  src="/src/assets/images/hero_detail_coat_1798719702784.jpg"
                  alt="The Deconstructed Trench"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>

            <div className="lg:hidden relative z-10 mt-auto pt-24">
              <p className="text-[10px] uppercase tracking-[0.12em] text-[#524D45] dark:text-[#BDB7AE]">
                Curated Edits
              </p>
              <p className="font-editorial text-lg leading-tight mt-1">
                The Deconstructed Trench
              </p>
            </div>
          </button>

          {/* Center Essentials Flat-lay Card */}
          <button
            type="button"
            onClick={() => navigate('/category/knitwear')}
            className="col-span-1 lg:col-span-4 text-left p-4 md:p-6 border-b lg:border-b-0 lg:border-r border-[#E3DFD8] dark:border-[#292825] flex flex-col justify-between group hover:bg-[#EAE6DE] dark:hover:bg-[#1E1D1B] transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E] tabular-nums">
                  01 / Essentials
                </p>
                <p className="font-editorial text-xl md:text-2xl mt-1">Knitwear</p>
                <p className="text-sm font-medium tabular-nums mt-0.5">
                  From {formatBDT(5400, settings.currencySymbol)}
                </p>
              </div>
              <span className="hidden sm:inline text-[11px] uppercase tracking-[0.1em] text-[#6B645A] dark:text-[#9C968E] tabular-nums">
                {categories.find((c) => c.slug === 'knitwear')?.productCount ?? 2} pieces
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="aspect-[4/3] sm:aspect-square bg-[#E9E5DC] dark:bg-[#232220] overflow-hidden border border-[#E3DFD8] dark:border-[#292825]">
                <SafeImage
                  src="/src/assets/images/product_knit_studio_1798719704503.jpg"
                  alt="Bone fisherman knitwear"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="hidden sm:block aspect-square bg-[#E9E5DC] dark:bg-[#232220] overflow-hidden border border-[#E3DFD8] dark:border-[#292825]">
                <SafeImage
                  src="/src/assets/images/product_hoodie_studio_1798719702871.jpg"
                  alt="Charcoal heavyweight hoodie"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </button>

          {/* Right Sculptural Silhouette Carousel Card */}
          <div className="col-span-2 lg:col-span-4 p-4 md:p-6 flex flex-col justify-between">
            <div className="grid grid-cols-12 gap-4 items-center flex-1">
              <button
                type="button"
                onClick={() => navigate(`/product/${currentSilhouette.slug}`)}
                className="col-span-5 h-[160px] lg:h-[220px] overflow-hidden border border-[#E3DFD8] dark:border-[#292825] bg-[#E8E3DA] dark:bg-[#232220]"
              >
                <SafeImage
                  src={currentSilhouette.image}
                  alt={currentSilhouette.title}
                  className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-500"
                />
              </button>
              <div className="col-span-7 flex flex-col justify-between h-full py-1">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E] tabular-nums">
                    {String(silhouetteIdx + 1).padStart(2, '0')} / {String(silhouetteHighlights.length).padStart(2, '0')}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${currentSilhouette.slug}`)}
                    className="text-left font-editorial text-xl leading-snug mt-1.5 hover:opacity-70 transition-opacity"
                  >
                    {currentSilhouette.title}
                  </button>
                  <p className="text-sm tabular-nums text-[#524D45] dark:text-[#BDB7AE] mt-1">
                    {formatBDT(currentSilhouette.price, settings.currencySymbol)}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#DED9D0] dark:border-[#292825]">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
                    Prev / Next
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous featured look"
                      onClick={() =>
                        setSilhouetteIdx(
                          (idx) => (idx - 1 + silhouetteHighlights.length) % silhouetteHighlights.length,
                        )
                      }
                      className="p-2 border border-[#CFC9BF] dark:border-[#34322E] hover:bg-[#141413] hover:text-[#F7F6F3] dark:hover:bg-[#F2F0EC] dark:hover:text-[#0F0F0E] transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next featured look"
                      onClick={() =>
                        setSilhouetteIdx((idx) => (idx + 1) % silhouetteHighlights.length)
                      }
                      className="p-2 border border-[#CFC9BF] dark:border-[#34322E] hover:bg-[#141413] hover:text-[#F7F6F3] dark:hover:bg-[#F2F0EC] dark:hover:text-[#0F0F0E] transition-colors"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE COLLECTION GRID (New Arrivals | Trending | Best Sellers | All) */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 py-10 md:py-16 border-t border-[#E3DFD8] dark:border-[#292825]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
              Seasonal Release
            </p>
            <h2 className="font-editorial text-3xl md:text-4xl mt-1.5 tracking-[-0.01em]">
              Curated Wardrobe
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter collection"
            className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 bg-[#EFECE6] dark:bg-[#1A1917] p-1 border border-[#E3DFD8] dark:border-[#292825]"
          >
            {(
              [
                ['new_arrival', 'New Arrivals'],
                ['trending', 'Trending'],
                ['best_seller', 'Best Sellers'],
                ['all', 'All Pieces'],
              ] as Array<[TabKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                type="button"
                aria-selected={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={`px-4 py-2 text-[11px] uppercase tracking-[0.12em] whitespace-nowrap text-center transition-colors ${
                  activeTab === key
                    ? 'bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E]'
                    : 'text-[#524D45] dark:text-[#A8A29A] hover:text-[#141413] dark:hover:text-[#F2F0EC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[3/4] bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
                <div className="h-3 w-20 bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
                <div className="h-4 w-3/4 bg-[#E8E3DA] dark:bg-[#1F1E1C]" />
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`grid grid-cols-2 ${
              displayedProducts.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
            } gap-x-4 gap-y-10 md:gap-x-6`}
          >
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2 border border-[#141413] dark:border-[#F2F0EC] px-8 py-3.5 text-[11px] font-medium uppercase tracking-[0.14em] hover:bg-[#141413] hover:text-[#F7F6F3] dark:hover:bg-[#F2F0EC] dark:hover:text-[#0F0F0E] transition-colors"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 4. EDITORIAL PROMO BANNER */}
      <section className="max-w-[1440px] mx-auto px-4 md:px-8 pb-16">
        <div className="relative overflow-hidden border border-[#E3DFD8] dark:border-[#292825] min-h-[340px] md:min-h-[420px] flex items-end bg-[#1D1C1A]">
          <SafeImage
            src="/src/assets/images/hero_campaign_main_1798719703363.jpg"
            alt="Maison Kala winter campaign"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
          <div className="relative z-10 p-6 md:p-12 lg:p-16 max-w-xl text-[#F7F6F3]">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#DDD7CC]">
              First Order Code: WELCOME10
            </p>
            <h2 className="font-editorial text-3xl md:text-5xl mt-2 leading-[1.05]">
              Tailored for Motion. Built to Endure.
            </h2>
            <p className="mt-3 text-sm md:text-[15px] text-[#E5E0D7] leading-relaxed">
              Apply WELCOME10 at demo checkout for 10% off your first order (up to ৳2,500) plus complimentary Dhaka delivery over {formatBDT(settings.freeDeliveryThreshold, settings.currencySymbol)}.
            </p>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="mt-6 inline-flex items-center gap-2 bg-[#F7F6F3] text-[#141413] px-6 py-3.5 text-[11px] font-medium uppercase tracking-[0.14em] hover:bg-white transition-colors"
            >
              <span>Shop the Edit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 5. NEWSLETTER BAND */}
      <section className="border-t border-[#E3DFD8] dark:border-[#292825] bg-[#F2F0EC] dark:bg-[#141413]">
        <div className="max-w-2xl mx-auto px-4 md:px-8 py-14 md:py-20 text-center">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B645A] dark:text-[#9C968E]">
            Private Dispatches
          </p>
          <h2 className="font-editorial text-2xl md:text-3xl mt-2">
            Early access to limited drops
          </h2>
          <p className="mt-2.5 text-sm text-[#5A554D] dark:text-[#A8A29A]">
            Quiet monthly notes on new garment runs, restocks, and Dhaka showroom openings.
          </p>
          <form onSubmit={handleSubscribe} className="mt-7 flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 px-4 py-3 text-sm bg-[#F7F6F3] dark:bg-[#0F0F0E] border border-[#CFC9BF] dark:border-[#34322E] outline-none focus:border-[#141413] dark:focus:border-[#F2F0EC]"
            />
            <button
              type="submit"
              disabled={submittingEmail}
              className="px-6 py-3 bg-[#141413] text-[#F7F6F3] dark:bg-[#F2F0EC] dark:text-[#0F0F0E] text-[11px] font-medium uppercase tracking-[0.14em] hover:opacity-85 disabled:opacity-50 whitespace-nowrap"
            >
              {submittingEmail ? 'Saving…' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
