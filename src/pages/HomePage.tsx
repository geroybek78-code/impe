import {
  ArrowRight,
  ChevronDown,
  Globe2,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  Search,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { BookingForm } from '../components/BookingForm.tsx';
import { TourCard } from '../components/TourCard.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import {
  fetchApprovedReviews,
  fetchBookingToursSelector,
  fetchDestinations,
  fetchNews,
  fetchOffers,
  fetchTours,
  submitReview,
} from '../lib/api.ts';
import { getCachedSeedTours } from '../shared/catalog.ts';
import type { Destination, Language, NewsItem, Offer, Review, SiteSettings, Tour } from '../shared/types.ts';
import {
  asArray,
  DEFAULT_SITE_SETTINGS,
  isSafeExternalUrl,
  isSafeImageSrc,
  isSafeTelHref,
  normalizeSiteSettings,
  resolvePublicAssetUrl,
} from '../shared/validation.ts';

interface HomePageProps {
  lang: Language;
  siteSettings?: SiteSettings;
  syncVersion?: number;
  onChangeLang: (lang: Language) => void;
  onNavigate: (path: string) => void;
}

export function HomePage({
  lang,
  siteSettings = DEFAULT_SITE_SETTINGS,
  syncVersion = 0,
  onChangeLang,
  onNavigate,
}: HomePageProps) {
  const safeSettings = useMemo(() => normalizeSiteSettings(siteSettings), [siteSettings]);
  const t = TRANSLATIONS[lang];
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [featuredTours, setFeaturedTours] = useState<Tour[]>([]);
  const [specialOffers, setSpecialOffers] = useState<Tour[]>([]);
  const [promoOffers, setPromoOffers] = useState<Offer[]>([]);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [bookingCatalogTours, setBookingCatalogTours] = useState<Tour[]>(() => getCachedSeedTours());
  const [reviews, setReviews] = useState<Review[]>([]);
  const [totalPackages, setTotalPackages] = useState(364);
  const [verifiedPackages, setVerifiedPackages] = useState(0);

  // Hero search controls
  const [searchCountry, setSearchCountry] = useState('');
  const [searchDestination, setSearchDestination] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [searchStars, setSearchStars] = useState('');

  // FAQ accordion state
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Verified review submission modal/panel
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revCode, setRevCode] = useState('');
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState('');
  const [revSuccess, setRevSuccess] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    setLoadError('');
    const handleErr = (err: unknown) => {
      if (!active) return;
      const msg = err instanceof Error ? err.message : 'Service temporarily unavailable';
      setLoadError((prev) => prev || msg);
    };

    fetchDestinations().then((d) => active && setDestinations(asArray(d))).catch(handleErr);
    fetchTours({ featured: true, limit: 6 })
      .then((res) => active && setFeaturedTours(asArray(res?.items)))
      .catch(handleErr);
    fetchTours({ limit: 12 })
      .then((res) => {
        if (!active) return;
        setTotalPackages(res?.total || 364);
        setVerifiedPackages(res?.verifiedTotal ?? 0);
      })
      .catch(handleErr);
    fetchBookingToursSelector()
      .then((items) => {
        if (!active) return;
        setBookingCatalogTours(asArray(items));
      })
      .catch(handleErr);
    fetchTours({ specialOffer: true, limit: 4 })
      .then((res) => active && setSpecialOffers(asArray(res?.items)))
      .catch(handleErr);
    fetchOffers().then((o) => active && setPromoOffers(asArray(o))).catch(handleErr);
    fetchNews().then((n) => active && setNewsItems(asArray(n))).catch(handleErr);
    fetchApprovedReviews().then((r) => active && setReviews(asArray(r))).catch(handleErr);

    return () => {
      active = false;
    };
  }, [syncVersion]);

  const safeDestinations = useMemo(() => asArray(destinations), [destinations]);
  const safeFeaturedTours = useMemo(() => asArray(featuredTours), [featuredTours]);
  const safeSpecialOffers = useMemo(() => asArray(specialOffers), [specialOffers]);
  const safePromoOffers = useMemo(() => asArray(promoOffers), [promoOffers]);
  const safeNewsItems = useMemo(() => asArray(newsItems), [newsItems]);
  const safeBookingCatalogTours = useMemo(() => asArray(bookingCatalogTours), [bookingCatalogTours]);
  const safeReviews = useMemo(() => asArray(reviews), [reviews]);

  const uniqueCountries = useMemo(
    () => Array.from(new Set(safeDestinations.map((d) => d.country).filter(Boolean))).sort(),
    [safeDestinations]
  );

  const filteredDestinations = useMemo(() => {
    if (!searchCountry) return safeDestinations;
    return safeDestinations.filter((d) => d.country === searchCountry);
  }, [safeDestinations, searchCountry]);

  const popularWithPhotos = useMemo(
    () => safeDestinations.filter((d) => Boolean(d?.coverImageUrl)).slice(0, 5),
    [safeDestinations]
  );

  const realHotelPhotos = useMemo(() => {
    const items: Array<{ tour: Tour; photoUrl: string; caption: string }> = [];
    const seen = new Set<string>();
    const combinedTours = [
      ...safeFeaturedTours,
      ...safeSpecialOffers,
      ...safeBookingCatalogTours,
    ];
    for (const tour of combinedTours) {
      if (!tour || typeof tour !== 'object') continue;
      const gallery = asArray(tour.hotelGallery);
      if (gallery.length > 0) {
        const photo = gallery[0];
        if (photo?.url && !seen.has(tour.id)) {
          seen.add(tour.id);
          items.push({
            tour,
            photoUrl: photo.url,
            caption: photo.description || `${tour.hotelName} · ${tour.destination}`,
          });
        }
      }
      if (items.length >= 6) break;
    }
    return items;
  }, [safeFeaturedTours, safeSpecialOffers, safeBookingCatalogTours]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCountry) params.set('country', searchCountry);
    if (searchDestination) params.set('destination', searchDestination);
    if (searchDate) params.set('departureDate', searchDate);
    if (searchStars) params.set('stars', searchStars);
    const qs = params.toString();
    onNavigate(qs ? `/tours?${qs}` : '/tours');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError('');
    setRevSuccess('');
    try {
      const res = await submitReview({
        bookingCode: revCode,
        tourId: 'IMP-001',
        authorName: revAuthor,
        rating: revRating,
        comment: revComment,
      });
      setRevSuccess(res.message);
      setRevCode('');
      setRevAuthor('');
      setRevComment('');
    } catch (err) {
      setRevError((err as Error).message);
    }
  };

  const getDestDescription = (d: Destination) => {
    if (lang === 'ru') return d.descriptionRu;
    if (lang === 'en') return d.descriptionEn;
    return d.descriptionUz;
  };

  const heroEyebrow =
    lang === 'ru'
      ? safeSettings.heroEyebrowRu
      : lang === 'en'
        ? safeSettings.heroEyebrowEn
        : safeSettings.heroEyebrowUz;
  const heroTitle =
    lang === 'ru'
      ? safeSettings.heroTitleRu
      : lang === 'en'
        ? safeSettings.heroTitleEn
        : safeSettings.heroTitleUz;
  const heroSubtitle =
    lang === 'ru'
      ? safeSettings.heroSubtitleRu
      : lang === 'en'
        ? safeSettings.heroSubtitleEn
        : safeSettings.heroSubtitleUz;
  const heroImageUrl = resolvePublicAssetUrl(
    isSafeImageSrc(safeSettings.heroImageUrl)
      ? safeSettings.heroImageUrl
      : DEFAULT_SITE_SETTINGS.heroImageUrl
  );

  const specialBanner =
    lang === 'ru'
      ? safeSettings.specialBannerRu
      : lang === 'en'
        ? safeSettings.specialBannerEn
        : safeSettings.specialBannerUz;

  const aboutTitle =
    lang === 'ru'
      ? safeSettings.aboutTitleRu
      : lang === 'en'
        ? safeSettings.aboutTitleEn
        : safeSettings.aboutTitleUz;
  const aboutBody =
    lang === 'ru'
      ? safeSettings.aboutBodyRu
      : lang === 'en'
        ? safeSettings.aboutBodyEn
        : safeSettings.aboutBodyUz;
  const aboutMission =
    lang === 'ru'
      ? safeSettings.aboutMissionRu
      : lang === 'en'
        ? safeSettings.aboutMissionEn
        : safeSettings.aboutMissionUz;
  const aboutApproach =
    lang === 'ru'
      ? safeSettings.aboutApproachRu
      : lang === 'en'
        ? safeSettings.aboutApproachEn
        : safeSettings.aboutApproachUz;
  const aboutImageUrl = resolvePublicAssetUrl(
    isSafeImageSrc(safeSettings.aboutImageUrl)
      ? safeSettings.aboutImageUrl
      : DEFAULT_SITE_SETTINGS.aboutImageUrl
  );

  const officeAddress =
    lang === 'ru'
      ? safeSettings.officeAddressRu
      : lang === 'en'
        ? safeSettings.officeAddressEn
        : safeSettings.officeAddressUz;
  const workingHours =
    lang === 'ru'
      ? safeSettings.workingHoursRu
      : lang === 'en'
        ? safeSettings.workingHoursEn
        : safeSettings.workingHoursUz;
  const safeTelegramUrl = isSafeExternalUrl(safeSettings.telegramUrl)
    ? safeSettings.telegramUrl
    : DEFAULT_SITE_SETTINGS.telegramUrl;
  const safePhoneHref = isSafeTelHref(safeSettings.phoneHref)
    ? safeSettings.phoneHref
    : DEFAULT_SITE_SETTINGS.phoneHref;

  return (
    <main>
      {loadError && (
        <div
          role="alert"
          data-testid="home-load-error"
          className="border-b border-red-300 bg-red-50 px-6 py-3 text-center text-xs text-red-900"
        >
          {loadError}
        </div>
      )}
      {/* 1. 3D LUXURY HERO WITH DESTINATION SEARCH */}
      <section className="relative overflow-hidden bg-[#0A0A0B] text-[#FAF9F6]">
        <img
          src={heroImageUrl}
          alt="IMPERIYA TRAVEL.UZ — Luxury hospitality sanctuary"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-[#0A0A0B]" />

        <div className="relative mx-auto max-w-[1320px] px-6 pt-8 pb-16 lg:pt-12 lg:pb-24">
          {/* Eyebrow & Language Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5">
            <p className="text-xs font-medium tracking-wide text-[#DFC389]">
              {heroEyebrow}
            </p>
            <div className="flex items-center gap-1 rounded-lg border border-white/20 bg-black/40 p-1">
              {(['uz', 'ru', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold uppercase transition-colors whitespace-nowrap shrink-0 ${
                    lang === code
                      ? 'bg-[#C8A45D] text-[#0A0A0B]'
                      : 'text-[#FAF9F6]/80 hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7"
            >
              <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#FAF9F6] text-balance sm:text-5xl lg:text-6xl">
                {heroTitle}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#E2DFD7] sm:text-lg">
                {heroSubtitle}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('/tours')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C8A45D] px-6 py-3 text-sm font-semibold text-[#0A0A0B] transition-colors duration-150 hover:bg-[#DFC389] whitespace-nowrap shrink-0"
                >
                  <span>{t.hero.ctaExplore}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/booking')}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-black/35 px-5 py-3 text-sm font-semibold text-[#FAF9F6] transition-colors hover:border-[#C8A45D] hover:text-[#DFC389] whitespace-nowrap shrink-0"
                >
                  <span>{t.nav.bookNow}</span>
                </button>
                <span className="font-mono text-xs tabular-nums text-[#D6D3CC]">
                  {totalPackages} · {t.hero.ctaCatalogCount}
                </span>
              </div>
            </motion.div>

            {/* 3D Architectural Luxury Glass Card */}
            <motion.div
              initial={{ opacity: 0, y: 24, rotateX: 4 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="luxury-3d-stage lg:col-span-5"
            >
              <div className="luxury-3d-card luxury-glass-dark rounded-2xl border border-[#C8A45D]/30 p-6 text-[#FAF9F6]">
                <div className="flex items-center justify-between border-b border-white/10 pb-4 text-xs">
                  <span className="font-mono uppercase tracking-widest text-[#DFC389]">
                    IMPERIYA TRAVEL.UZ
                  </span>
                  <span className="font-mono text-[#B5B3AD] tabular-nums">
                    {uniqueCountries.length > 0 ? `${uniqueCountries.length}+` : '...'}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="text-[11px] text-[#B5B3AD]">{t.catalog.showingResults}</p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#FAF9F6]">
                      {totalPackages}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="text-[11px] text-[#B5B3AD]">{t.catalog.verifiedCountLabel}</p>
                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#DFC389]">
                      {verifiedPackages}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[#D6D3CC]">
                  {specialBanner}
                </p>

                <div className="mt-5 flex flex-wrap gap-2.5 border-t border-white/10 pt-4">
                  <a
                    href={safeTelegramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-3.5 py-2.5 text-xs font-semibold text-[#0A0A0B] transition-colors hover:bg-[#DFC389]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Telegram</span>
                  </a>
                  <a
                    href={safePhoneHref}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/20 px-3.5 py-2.5 text-xs font-semibold tabular-nums text-white transition-colors hover:border-[#C8A45D] hover:text-[#DFC389]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{safeSettings.phoneDisplay}</span>
                  </a>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Search Engine Strip */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-12 grid grid-cols-1 gap-3 rounded-xl border border-white/15 bg-[#141417]/95 p-4 backdrop-blur-md sm:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <label htmlFor="hero-country" className="block text-[11px] font-medium text-[#B5B3AD]">
                {t.hero.searchCountry}
              </label>
              <select
                id="hero-country"
                value={searchCountry}
                onChange={(e) => {
                  setSearchCountry(e.target.value);
                  setSearchDestination('');
                }}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2.5 text-sm text-white focus:border-[#C8A45D] focus:outline-none"
              >
                <option value="">{t.hero.allCountries}</option>
                {uniqueCountries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hero-dest" className="block text-[11px] font-medium text-[#B5B3AD]">
                {t.hero.searchDestination}
              </label>
              <select
                id="hero-dest"
                value={searchDestination}
                onChange={(e) => setSearchDestination(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2.5 text-sm text-white focus:border-[#C8A45D] focus:outline-none"
              >
                <option value="">{t.hero.allDestinations}</option>
                {filteredDestinations.map((d) => (
                  <option key={d.id} value={d.city}>
                    {d.city} ({d.country})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="hero-date" className="block text-[11px] font-medium text-[#B5B3AD]">
                {t.hero.searchDate}
              </label>
              <input
                id="hero-date"
                type="date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2.5 text-sm text-white tabular-nums [color-scheme:dark] focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="hero-stars" className="block text-[11px] font-medium text-[#B5B3AD]">
                {t.hero.searchStars}
              </label>
              <select
                id="hero-stars"
                value={searchStars}
                onChange={(e) => setSearchStars(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2.5 text-sm text-white focus:border-[#C8A45D] focus:outline-none"
              >
                <option value="">{t.hero.anyStars}</option>
                <option value="5">5 ★ Luxury</option>
                <option value="4">4 ★ Premium</option>
                <option value="3">3 ★ Select</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-4 py-2.5 text-sm font-semibold text-[#0A0A0B] transition-colors duration-150 hover:bg-[#DFC389] whitespace-nowrap"
              >
                <Search className="h-4 w-4" />
                <span>{t.hero.searchSubmit}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 2. POPULAR COUNTRIES & CITIES */}
      <section id="destinations" className="mx-auto max-w-[1320px] px-6 py-16 lg:py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111113] text-balance">
              {t.sections.popularDestinations}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#55555D]">{t.sections.popularSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/tours')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111113] hover:text-[#9D7B38] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.sections.allDestinationsLink}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="luxury-3d-stage mt-10 grid grid-cols-1 gap-6 md:grid-cols-6">
          {popularWithPhotos.map((dest, idx) => {
            const colSpan = idx < 2 ? 'md:col-span-3' : 'md:col-span-2';
            return (
              <a
                key={dest.id}
                href={`/tours?country=${encodeURIComponent(dest.country)}&destination=${encodeURIComponent(dest.city)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(
                    `/tours?country=${encodeURIComponent(dest.country)}&destination=${encodeURIComponent(dest.city)}`
                  );
                }}
                className={`luxury-3d-card group relative overflow-hidden rounded-xl bg-[#141417] ${colSpan}`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={resolvePublicAssetUrl(dest.coverImageUrl)}
                    alt={`${dest.city}, ${dest.country}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <div className="flex items-center gap-2 text-xs text-[#DFC389]">
                    <span>{dest.country}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{dest.tourCount ?? 0}</span>
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-semibold">{dest.city}</h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#E2DFD7]">
                    {getDestDescription(dest)}
                  </p>
                </div>
              </a>
            );
          })}
        </div>

        {/* Full 25+ Country & Destination Index */}
        <div className="mt-10 border-t border-black/10 pt-8">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 lg:grid-cols-5">
            {safeDestinations.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() =>
                  onNavigate(
                    `/tours?country=${encodeURIComponent(d.country)}&destination=${encodeURIComponent(d.city)}`
                  )
                }
                className="flex items-center justify-between border-b border-black/8 py-2 text-left text-xs transition-colors hover:border-[#C8A45D] hover:text-[#9D7B38]"
              >
                <span className="truncate font-medium text-[#111113]">
                  {d.city}, {d.country}
                </span>
                <span className="ml-2 font-mono tabular-nums text-[#6B6A66]">
                  {d.tourCount ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. FEATURED TOUR PACKAGES */}
      <section className="border-y border-black/10 bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111113]">
                {t.sections.featuredTours}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#55555D]">{t.sections.featuredSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/tours')}
              className="inline-flex items-center gap-2 rounded-lg border border-black/15 px-4 py-2 text-xs font-semibold text-[#111113] transition-colors hover:border-[#0A0A0B] hover:bg-[#0A0A0B] hover:text-white whitespace-nowrap shrink-0"
            >
              <span>{t.hero.ctaExplore}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {safeFeaturedTours.map((tour) => (
              <TourCard
                key={tour.id}
                tour={tour}
                lang={lang}
                onOpen={(item, hash) => onNavigate(`/tours/${item.slug}${hash || ''}`)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. REAL HOTEL & DESTINATION GALLERIES */}
      <section className="mx-auto max-w-[1320px] px-6 py-16 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111113]">
              {t.sections.galleriesTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#55555D]">{t.sections.galleriesSubtitle}</p>
          </div>
        </div>

        {realHotelPhotos.length > 0 ? (
          <div className="luxury-3d-stage mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {realHotelPhotos.map(({ tour, photoUrl, caption }) => (
              <a
                key={tour.id}
                href={`/tours/${tour.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/tours/${tour.slug}`);
                }}
                className="luxury-3d-card group overflow-hidden rounded-xl border border-black/10 bg-white"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#141417]">
                  <img
                    src={resolvePublicAssetUrl(photoUrl)}
                    alt={caption}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4">
                  <p className="font-mono text-[11px] text-[#9D7B38]">
                    {tour.id} · {tour.country} · {tour.destination}
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold text-[#111113]">
                    {tour.hotelName}
                  </p>
                  <p className="mt-1 text-xs text-[#6B6A66] line-clamp-1">{caption}</p>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {popularWithPhotos.slice(0, 4).map((dest) => (
              <a
                key={dest.id}
                href={`/tours?country=${encodeURIComponent(dest.country)}&destination=${encodeURIComponent(dest.city)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(
                    `/tours?country=${encodeURIComponent(dest.country)}&destination=${encodeURIComponent(dest.city)}`
                  );
                }}
                className="luxury-3d-card group overflow-hidden rounded-xl border border-black/10 bg-white"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#141417]">
                  <img
                    src={resolvePublicAssetUrl(dest.coverImageUrl)}
                    alt={`${dest.city}, ${dest.country}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4">
                  <p className="text-xs font-medium text-[#9D7B38]">{dest.country}</p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-[#111113]">{dest.city}</p>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* 5. WHY CHOOSE IMPERIYA TRAVEL & SPECIAL OFFERS */}
      <section className="border-t border-black/10 bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111113]">
                {t.sections.whyChooseTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#55555D]">
                {t.sections.whyChooseSubtitle}
              </p>

              <div className="mt-8 space-y-6">
                {t.whyItems.map((item) => (
                  <div key={item.num} className="border-t border-black/10 pt-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold text-[#9D7B38] tabular-nums">
                        {item.num}.
                      </span>
                      <h3 className="text-base font-semibold text-[#111113]">{item.title}</h3>
                    </div>
                    <p className="mt-1.5 pl-7 text-sm leading-relaxed text-[#55555D]">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="mb-6">
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111113]">
                  {t.sections.specialOffers}
                </h2>
                <p className="mt-2 text-sm text-[#55555D]">{specialBanner}</p>
              </div>
              {safePromoOffers.length > 0 && (
                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {safePromoOffers.slice(0, 2).map((offer) => {
                    const offerTitle =
                      lang === 'ru'
                        ? offer.titleRu
                        : lang === 'en'
                          ? offer.titleEn
                          : offer.titleUz;
                    const offerDesc =
                      lang === 'ru'
                        ? offer.descriptionRu
                        : lang === 'en'
                          ? offer.descriptionEn
                          : offer.descriptionUz;
                    return (
                      <article
                        key={offer.id}
                        className="rounded-xl border border-[#C8A45D]/40 bg-[#FAF9F6] p-5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono font-semibold uppercase text-[#9D7B38]">
                              {offer.badge || offer.country}
                            </span>
                            {offer.discountText && (
                              <span className="font-mono font-semibold text-[#111113]">
                                {offer.discountText}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-2 font-display text-lg font-semibold text-[#111113]">
                            {offerTitle}
                          </h3>
                          {offerDesc && (
                            <p className="mt-1.5 text-xs leading-relaxed text-[#55555D] line-clamp-2">
                              {offerDesc}
                            </p>
                          )}
                        </div>
                        <div className="mt-4 flex items-center justify-between text-xs pt-3 border-t border-black/8">
                          <span className="text-[#6B6A66]">
                            {offer.destination || offer.country}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate(
                                offer.tourId
                                  ? `/tours/${encodeURIComponent(offer.tourId)}`
                                  : offer.country
                                    ? `/tours?country=${encodeURIComponent(offer.country)}`
                                    : '/tours'
                              )
                            }
                            className="font-semibold text-[#111113] hover:text-[#9D7B38]"
                          >
                            {t.tour.viewDetails} →
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {safeSpecialOffers.map((tour) => (
                  <TourCard
                    key={tour.id}
                    tour={tour}
                    lang={lang}
                    onOpen={(item, hash) => onNavigate(`/tours/${item.slug}${hash || ''}`)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. BIZ HAQIMIZDA — ABOUT US (ADMIN-EDITABLE, ZERO INVENTED CLAIMS) */}
      <section id="about" className="bg-[#0A0A0B] py-16 text-[#FAF9F6] lg:py-24">
        <div className="mx-auto max-w-[1320px] px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="luxury-3d-stage lg:col-span-5">
              <div className="luxury-3d-card overflow-hidden rounded-2xl border border-[#C8A45D]/30 bg-[#141417]">
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={aboutImageUrl}
                    alt={aboutTitle}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="border-t border-white/10 p-5 text-xs text-[#D6D3CC]">
                  <p className="flex items-center gap-2 font-medium text-[#DFC389]">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{officeAddress}</span>
                  </p>
                  <p className="mt-1 text-[#9C9991]">{workingHours}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-widest text-[#DFC389]">
                {t.nav.about}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {aboutTitle}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#E2DFD7]">
                {aboutBody}
              </p>

              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                  <h3 className="text-sm font-semibold text-[#DFC389]">
                    {t.sections.aboutMissionLabel}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#D6D3CC]">
                    {aboutMission}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                  <h3 className="text-sm font-semibold text-[#DFC389]">
                    {t.sections.aboutApproachLabel}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#D6D3CC]">
                    {aboutApproach}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={safeTelegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C8A45D] px-5 py-3 text-xs font-semibold text-[#0A0A0B] transition-colors hover:bg-[#DFC389]"
                >
                  <Send className="h-4 w-4" />
                  <span>{t.booking.contactTelegramBtn}</span>
                </a>
                <a
                  href={safePhoneHref}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-5 py-3 text-xs font-semibold tabular-nums text-white transition-colors hover:border-[#C8A45D] hover:text-[#DFC389]"
                >
                  <Phone className="h-4 w-4" />
                  <span>{safeSettings.phoneDisplay}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. REAL CUSTOMER REVIEWS ONLY */}
      <section className="border-b border-black/10 bg-[#F2EFE9] py-16 lg:py-20">
        <div className="mx-auto max-w-[1320px] px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111113]">
                {t.sections.reviewsTitle}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#55555D]">{t.sections.reviewsSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowReviewForm((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-[#111113] transition-colors hover:border-[#0A0A0B] whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>{t.reviews.leaveReviewBtn}</span>
            </button>
          </div>

          {showReviewForm && (
            <form
              onSubmit={handleReviewSubmit}
              className="mt-6 rounded-xl border border-black/10 bg-white p-6 max-w-2xl"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="rev-code" className="block text-xs font-medium text-[#111113]">
                    {t.reviews.bookingCodeLabel}
                  </label>
                  <input
                    id="rev-code"
                    type="text"
                    required
                    value={revCode}
                    onChange={(e) => setRevCode(e.target.value)}
                    placeholder="BK-XXXXXX"
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="rev-author" className="block text-xs font-medium text-[#111113]">
                    {t.reviews.authorLabel}
                  </label>
                  <input
                    id="rev-author"
                    type="text"
                    required
                    value={revAuthor}
                    onChange={(e) => setRevAuthor(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="rev-rating" className="block text-xs font-medium text-[#111113]">
                    {t.reviews.ratingLabel}
                  </label>
                  <select
                    id="rev-rating"
                    value={revRating}
                    onChange={(e) => setRevRating(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} ★
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label htmlFor="rev-comment" className="block text-xs font-medium text-[#111113]">
                  {t.reviews.commentLabel}
                </label>
                <textarea
                  id="rev-comment"
                  rows={3}
                  required
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
                />
              </div>
              {revError && <p className="mt-2 text-xs text-red-700">{revError}</p>}
              {revSuccess && <p className="mt-2 text-xs text-emerald-800">{revSuccess}</p>}
              <button
                type="submit"
                className="mt-4 rounded-lg bg-[#0A0A0B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
              >
                {t.reviews.submitReview}
              </button>
            </form>
          )}

          {safeReviews.length === 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-black/10 bg-white p-8 lg:col-span-7">
                <div className="flex items-start gap-4">
                  <ShieldCheck className="h-6 w-6 shrink-0 text-[#9D7B38]" />
                  <div>
                    <h3 className="text-base font-semibold text-[#111113]">{t.reviews.emptyTitle}</h3>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#55555D]">
                      {t.reviews.emptyBody}
                    </p>
                  </div>
                </div>
              </div>
              <article className="rounded-xl border border-dashed border-[#C8A45D]/60 bg-white/70 p-6 lg:col-span-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wide text-[#9D7B38]">
                  {t.reviews.placeholderNotice}
                </p>
                <p className="mt-3 text-sm italic leading-relaxed text-[#55555D]">
                  &ldquo;{t.reviews.placeholderSampleComment}&rdquo;
                </p>
                <div className="mt-4 border-t border-black/8 pt-3 text-xs text-[#6B6A66]">
                  <p className="font-semibold text-[#111113]">{t.reviews.placeholderSampleAuthor}</p>
                  <p>{t.reviews.placeholderSampleRoute}</p>
                </div>
              </article>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {safeReviews.map((rev) => (
                <article key={rev.id} className="luxury-3d-card flex flex-col overflow-hidden rounded-xl border border-black/10 bg-white">
                  {rev.photoUrl && isSafeImageSrc(rev.photoUrl) && (
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#141417]">
                      <img
                        src={resolvePublicAssetUrl(rev.photoUrl)}
                        alt={`${rev.authorName} travel feedback`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#6B6A66]">
                        <span className="font-mono">{rev.bookingCode}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#9D7B38]">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#111113]">{rev.comment}</p>
                    </div>
                    <div className="mt-4 border-t border-black/8 pt-3">
                      <p className="text-xs font-semibold text-[#111113]">{rev.authorName}</p>
                      {rev.destinationNote && (
                        <p className="text-[11px] text-[#6B6A66]">{rev.destinationNote}</p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7b. NEWS & ANNOUNCEMENTS */}
      {safeNewsItems.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-6 pt-16 lg:pt-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111113]">
                {t.sections.newsTitle}
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#55555D]">{t.sections.newsSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="inline-flex items-center gap-2 self-start rounded-lg border border-black/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#111113] transition-colors hover:border-[#C8A45D]"
            >
              <span>{t.sections.viewAllNews}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {safeNewsItems.slice(0, 3).map((item) => {
              const title =
                (lang === 'ru' ? item.titleRu : lang === 'en' ? item.titleEn : item.titleUz) ||
                item.titleUz;
              const summary =
                (lang === 'ru'
                  ? item.summaryRu
                  : lang === 'en'
                    ? item.summaryEn
                    : item.summaryUz) || item.summaryUz;
              return (
                <article
                  key={item.id}
                  className="luxury-3d-card flex flex-col overflow-hidden rounded-xl border border-black/10 bg-white"
                >
                  {item.imageUrl && isSafeImageSrc(item.imageUrl) && (
                    <div className="aspect-[16/9] w-full overflow-hidden bg-[#141417]">
                      <img
                        src={resolvePublicAssetUrl(item.imageUrl)}
                        alt={title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="rounded bg-[#0A0A0B] px-2 py-0.5 font-semibold text-[#DFC389]">
                          {item.category === 'announcement' ? "E'lon" : t.nav.news}
                        </span>
                        <span className="font-mono text-[#6B6A66]">
                          {item.publishedAt.slice(0, 10)}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-semibold text-[#111113]">
                        {title}
                      </h3>
                      {summary && (
                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#55555D]">
                          {summary}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('/news')}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9D7B38] hover:text-[#111113]"
                    >
                      <span>{t.sections.viewAllNews}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 8. FAQ SECTION */}
      <section id="faq" className="mx-auto max-w-[1320px] px-6 py-16 lg:py-20">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111113]">
            {t.sections.faqTitle}
          </h2>
          <p className="mt-2 text-sm text-[#55555D]">{t.sections.faqSubtitle}</p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {t.faqItems.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className="rounded-xl border border-black/10 bg-white overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#111113] hover:bg-[#FAF9F6]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#9D7B38] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-black/8 px-5 py-4 text-xs leading-relaxed text-[#55555D]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. CONTACT & INSTANT BOOKING SECTION */}
      <section id="contact" className="mx-auto max-w-[1320px] px-6 pb-20">
        <div className="rounded-2xl border border-black/10 bg-[#0A0A0B] p-6 text-[#FAF9F6] sm:p-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-widest text-[#DFC389]">
                IMPERIYA TRAVEL.UZ
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-white">
                {t.sections.contactTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#B5B3AD]">
                {t.sections.contactSubtitle}
              </p>

              <div className="mt-7 space-y-4 border-t border-white/10 pt-6 text-xs text-[#D6D3CC]">
                <div>
                  <p className="font-semibold text-[#DFC389]">{t.contact.officeLabel}</p>
                  <p className="mt-1">{officeAddress}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#DFC389]">{t.contact.hoursLabel}</p>
                  <p className="mt-1">{workingHours}</p>
                </div>
                <div>
                  <p className="font-semibold text-[#DFC389]">{t.contact.channelsLabel}</p>
                  <p className="mt-1 text-[#9C9991]">{t.contact.channelsNote}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <a
                  href={safeTelegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-5 py-3 text-xs font-semibold text-[#0A0A0B] transition-colors hover:bg-[#DFC389]"
                >
                  <Send className="h-4 w-4" />
                  <span>{t.booking.contactTelegramBtn}</span>
                </a>
                <a
                  href={safePhoneHref}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 px-5 py-3 text-xs font-semibold tabular-nums text-white transition-colors hover:border-[#C8A45D] hover:text-[#DFC389]"
                >
                  <PhoneCall className="h-4 w-4" />
                  <span>{t.booking.callPhoneBtn} ({safeSettings.phoneDisplay})</span>
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('/tours')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold text-[#D6D3CC] transition-colors hover:text-white"
                >
                  <Globe2 className="h-4 w-4" />
                  <span>{t.hero.ctaExplore}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <BookingForm
                toursList={safeBookingCatalogTours}
                lang={lang}
                siteSettings={safeSettings}
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
