import {
  ArrowDown,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  PhoneCall,
  Plane,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookingForm } from '../components/BookingForm.tsx';
import { HotelMediaFrame } from '../components/HotelMediaFrame.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchTourById } from '../lib/api.ts';
import { updatePageSeo } from '../lib/seo.ts';
import type { Language, SiteSettings, Tour } from '../shared/types.ts';
import {
  asArray,
  DEFAULT_SITE_SETTINGS,
  formatCurrencyAmount,
  formatPriceLabel,
  formatSecondaryPriceLabel,
  isSafeExternalUrl,
  isSafeTelHref,
  normalizeSiteSettings,
  resolvePublicAssetUrl,
} from '../shared/validation.ts';

interface TourDetailPageProps {
  lang: Language;
  tourIdOrSlug: string;
  siteSettings?: SiteSettings;
  syncVersion?: number;
  onNavigate: (path: string) => void;
}

export function TourDetailPage({
  lang,
  tourIdOrSlug,
  siteSettings = DEFAULT_SITE_SETTINGS,
  syncVersion = 0,
  onNavigate,
}: TourDetailPageProps) {
  const safeSettings = useMemo(() => normalizeSiteSettings(siteSettings), [siteSettings]);
  const t = TRANSLATIONS[lang];
  const [tour, setTour] = useState<Tour | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const loadedKeyRef = useRef<string>('');

  useEffect(() => {
    let cancelled = false;
    const isSameTour = loadedKeyRef.current === tourIdOrSlug;
    if (!isSameTour) {
      setLoading(true);
      setActivePhotoIndex(0);
    }
    setError('');
    fetchTourById(tourIdOrSlug)
      .then((loaded) => {
        if (cancelled) return;
        loadedKeyRef.current = tourIdOrSlug;
        setTour(loaded);
      })
      .catch((err) => {
        if (cancelled) return;
        setError((err as Error).message || 'Tour not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tourIdOrSlug, syncVersion]);

  useEffect(() => {
    if (!tour) return;
    const desc =
      lang === 'ru'
        ? tour.descriptionRu
        : lang === 'en'
          ? tour.descriptionEn
          : tour.descriptionUz;
    updatePageSeo({
      title: `${tour.hotelName} (${tour.destination}) — ${safeSettings.siteName || 'IMPERIYA TRAVEL.UZ'}`,
      description: desc.slice(0, 158),
      canonicalPath: `/tours/${tour.slug}`,
      tour,
      siteSettings: safeSettings,
    });
  }, [tour, lang, safeSettings]);

  useEffect(() => {
    if (!loading && tour && window.location.hash === '#tour-booking-form') {
      requestAnimationFrame(() => {
        document.getElementById('tour-booking-form')?.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }
  }, [loading, tour]);

  if (loading) {
    return (
      <main className="mx-auto max-w-[1320px] px-6 py-14">
        <div className="h-96 animate-pulse rounded-xl border border-black/10 bg-white" />
      </main>
    );
  }

  if (error || !tour) {
    return (
      <main className="mx-auto max-w-[1320px] px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#111113]">{error || 'Tour not found'}</h1>
        <button
          type="button"
          onClick={() => onNavigate('/tours')}
          className="mt-6 rounded-lg bg-[#0A0A0B] px-5 py-2.5 text-xs font-semibold text-white"
        >
          {t.tour.backToCatalog}
        </button>
      </main>
    );
  }

  const description =
    lang === 'ru' ? tour.descriptionRu : lang === 'en' ? tour.descriptionEn : tour.descriptionUz;
  const isVerified = tour.verificationStatus === 'verified';
  const isPriceVerified = isVerified && tour.priceStatus === 'verified';
  const safeWebsite =
    tour.officialWebsite && isSafeExternalUrl(tour.officialWebsite) ? tour.officialWebsite : '';
  const priceText = formatPriceLabel(tour, lang);
  const secondaryPrice = formatSecondaryPriceLabel(tour);
  const prefilledNote = encodeURIComponent(
    `Assalomu alaykum! IMPERIYA TRAVEL.UZ: ${tour.id} — ${tour.hotelName} (${tour.destination}, ${tour.country})`
  );

  const safeTelegramUrl = isSafeExternalUrl(safeSettings.telegramUrl)
    ? safeSettings.telegramUrl
    : DEFAULT_SITE_SETTINGS.telegramUrl;
  const safePhoneHref = isSafeTelHref(safeSettings.phoneHref)
    ? safeSettings.phoneHref
    : DEFAULT_SITE_SETTINGS.phoneHref;

  const safeHotelPhotos = asArray<string>(tour.hotelPhotos);
  const safeHotelGallery = asArray(tour.hotelGallery);
  const safeFacilities = asArray<string>(tour.facilities);
  const safeAvailableDates = asArray<string>(tour.availableDates);
  const safeIncludedServices = asArray<string>(tour.includedServices);
  const safeExcludedServices = asArray<string>(tour.excludedServices);

  const galleryItems =
    safeHotelGallery.length > 0
      ? safeHotelGallery
      : safeHotelPhotos.map((url, idx) => ({ url, description: '', isMain: idx === 0 }));
  const currentGalleryItem = galleryItems[activePhotoIndex] || galleryItems[0];

  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${tour.longitude - 0.08}%2C${tour.latitude - 0.05}%2C${tour.longitude + 0.08}%2C${tour.latitude + 0.05}&layer=mapnik&marker=${tour.latitude}%2C${tour.longitude}`;

  return (
    <main className="mx-auto max-w-[1320px] px-6 py-10 lg:py-14">
      <button
        type="button"
        onClick={() => onNavigate('/tours')}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#55555D] hover:text-[#111113]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.tour.backToCatalog}</span>
      </button>

      {/* Header */}
      <div className="mt-5 border-b border-black/10 pb-6">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B6A66]">
          <span className="font-mono font-semibold text-[#111113]">{tour.id}</span>
          <span aria-hidden="true">·</span>
          <span>{tour.country}</span>
          <span aria-hidden="true">·</span>
          <span>{tour.destination}</span>
          <span aria-hidden="true">·</span>
          <span>{'★'.repeat(tour.hotelStars)}</span>
          <span aria-hidden="true">·</span>
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              isVerified ? 'text-[#15803D]' : 'text-[#9D7B38]'
            }`}
          >
            {isVerified ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            {isVerified ? t.tour.verified : t.tour.notVerified}
          </span>
        </div>

        <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
              {tour.hotelName}
            </h1>
            {tour.title && tour.title !== `${tour.hotelName} — ${tour.destination}` && (
              <p className="mt-1 text-sm font-medium text-[#9D7B38]">{tour.title}</p>
            )}
            <p className="mt-2 flex items-center gap-1.5 text-sm text-[#55555D]">
              <MapPin className="h-4 w-4 text-[#9D7B38]" />
              <span>{tour.hotelLocation}</span>
            </p>
            {!isVerified && (
              <p className="mt-2 inline-block rounded border border-[#C8A45D]/50 bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#9D7B38]">
                {t.demoBanner}
              </p>
            )}
          </div>

          <div className="text-left lg:text-right">
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#111113]">
              {priceText}
            </p>
            {secondaryPrice && (
              <p className="mt-0.5 font-mono text-xs tabular-nums text-[#6B6A66]">
                {secondaryPrice}
              </p>
            )}
            {isPriceVerified && (tour.pricePerPerson !== null || tour.priceForTwo !== null) && (
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-mono text-[#55555D] lg:justify-end">
                {tour.pricePerPerson !== null && (
                  <span>
                    {t.tour.pricePerPersonLabel}: {formatCurrencyAmount(tour.pricePerPerson, tour.currency)}
                  </span>
                )}
                {tour.priceForTwo !== null && (
                  <span>
                    {t.tour.priceForTwoLabel}: {formatCurrencyAmount(tour.priceForTwo, tour.currency)}
                  </span>
                )}
              </p>
            )}
            <p className="mt-0.5 text-xs text-[#6B6A66]">
              {tour.durationNights} {t.tour.nights} · {tour.mealPlan} · {tour.departureCity}
            </p>
            {tour.availablePlaces !== null && tour.availablePlaces !== undefined && (
              <p className="mt-1 font-mono text-xs tabular-nums text-[#9D7B38]">
                {t.tour.availablePlacesLabel}: {tour.availablePlaces}
              </p>
            )}
            <a
              href="#tour-booking-form"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('tour-booking-form')?.scrollIntoView({ behavior: 'auto', block: 'start' });
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#0A0A0B] px-4 py-2 text-xs font-semibold text-[#FAF9F6] transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
            >
              <span>{t.tour.bookTour}</span>
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Split: Gallery & Specs Left, Sticky Booking Right */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          {/* Hotel Photo Gallery or Honest Architectural Dossier Plate */}
          <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
            {galleryItems.length > 0 && currentGalleryItem ? (
              <div>
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#141417]">
                  <img
                    src={resolvePublicAssetUrl(currentGalleryItem.url)}
                    alt={currentGalleryItem.description || `${tour.hotelName} — ${activePhotoIndex + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                {currentGalleryItem.description && (
                  <div className="border-t border-black/10 bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#3A3A40]">
                    {currentGalleryItem.description}
                  </div>
                )}
                {galleryItems.length > 1 && (
                  <div className="flex gap-2 border-t border-black/10 p-3 overflow-x-auto">
                    {galleryItems.map((item, idx) => (
                      <button
                        key={item.url}
                        type="button"
                        onClick={() => setActivePhotoIndex(idx)}
                        className={`h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 ${
                          idx === activePhotoIndex ? 'border-[#C8A45D]' : 'border-transparent'
                        }`}
                      >
                        <img
                          src={resolvePublicAssetUrl(item.url)}
                          alt={item.description || `${tour.hotelName} ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <HotelMediaFrame tour={tour} lang={lang} aspectClass="aspect-[16/9]" />
                <div className="border-t border-black/10 bg-[#FAF9F6] px-5 py-3 text-xs text-[#55555D]">
                  {t.tour.photoPendingSub}
                </div>
              </div>
            )}
          </div>

          {/* Description, Dates, Facilities & Official Website */}
          <section className="rounded-xl border border-black/10 bg-white p-6">
            <h2 className="font-display text-2xl font-semibold text-[#111113]">{tour.hotelName}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#3A3A40]">{description}</p>

            {safeFacilities.length > 0 && (
              <div className="mt-5 border-t border-black/10 pt-5">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#111113]">
                  <Sparkles className="h-3.5 w-3.5 text-[#9D7B38]" />
                  <span>{t.tour.facilitiesLabel}</span>
                </h3>
                <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-[#3A3A40]">
                  {safeFacilities.map((facility) => (
                    <li key={facility} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#9D7B38]" />
                      <span>{facility}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-black/10 pt-5 sm:grid-cols-2 text-xs">
              <div>
                <p className="font-semibold text-[#111113]">{t.tour.flightLabel}</p>
                <p className="mt-1 flex items-start gap-1.5 text-[#55555D]">
                  <Plane className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9D7B38]" />
                  <span>{tour.flightInfo || t.tour.flightNotVerified}</span>
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#111113]">{t.tour.transferLabel}</p>
                <p className="mt-1 text-[#55555D]">
                  {tour.transferInfo || t.tour.transferNotVerified}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#111113]">{t.tour.departureDateLabel} / {t.tour.returnDateLabel}</p>
                <p className="mt-1 flex items-start gap-1.5 text-[#55555D]">
                  <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9D7B38]" />
                  <span className="font-mono">
                    {tour.departureDate
                      ? `${tour.departureDate}${tour.returnDate ? ` → ${tour.returnDate}` : ''}`
                      : t.tour.datesNotVerified}
                  </span>
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#111113]">{t.tour.availableDates}</p>
                <p className="mt-1 text-[#55555D] font-mono">
                  {safeAvailableDates.length > 0
                    ? safeAvailableDates.join(', ')
                    : tour.departureDate || t.tour.datesNotVerified}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#111113]">{t.tour.insuranceLabel}</p>
                <p className="mt-1 text-[#55555D]">
                  {tour.insuranceInfo || t.tour.insuranceNotVerified}
                </p>
              </div>
            </div>

            {(tour.priceValidUntil || tour.lastVerifiedAt || tour.supplierInfo) && (
              <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-black/8 bg-[#FAF9F6] p-4 sm:grid-cols-3 text-xs">
                {tour.priceValidUntil && (
                  <div>
                    <p className="text-[#6B6A66]">{t.tour.priceValidUntilLabel}</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#111113]">{tour.priceValidUntil}</p>
                  </div>
                )}
                {tour.lastVerifiedAt && (
                  <div>
                    <p className="text-[#6B6A66]">{t.tour.lastVerifiedAtLabel}</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#111113]">{tour.lastVerifiedAt}</p>
                  </div>
                )}
                {tour.supplierInfo && (
                  <div>
                    <p className="text-[#6B6A66]">{t.tour.supplierLabel}</p>
                    <p className="mt-0.5 font-medium text-[#111113]">{tour.supplierInfo}</p>
                  </div>
                )}
              </div>
            )}

            {safeWebsite && (
              <div className="mt-5 border-t border-black/10 pt-4">
                <a
                  href={safeWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9D7B38] hover:underline"
                >
                  <span>{t.tour.officialSite}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </section>

          {/* Included & Excluded Services */}
          <section className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-black/10 bg-white p-6">
              <h3 className="text-sm font-semibold text-[#111113]">{t.tour.included}</h3>
              <ul className="mt-3 space-y-2 text-xs text-[#3A3A40]">
                {safeIncludedServices.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-black/10 bg-white p-6">
              <h3 className="text-sm font-semibold text-[#111113]">{t.tour.excluded}</h3>
              <ul className="mt-3 space-y-2 text-xs text-[#3A3A40]">
                {safeExcludedServices.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B6A66]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Location Map */}
          <section className="rounded-xl border border-black/10 bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#111113]">{t.tour.locationMap}</h3>
              <span className="font-mono text-xs tabular-nums text-[#6B6A66]">
                {tour.latitude.toFixed(4)}, {tour.longitude.toFixed(4)}
              </span>
            </div>
            <div className="mt-4 overflow-hidden rounded-lg border border-black/10 bg-[#FAF9F6]">
              <iframe
                title={`Map of ${tour.hotelLocation}`}
                src={osmUrl}
                className="h-64 w-full border-0"
                loading="lazy"
              />
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#6B6A66]">
              <strong>{t.tour.sourcePolicy}:</strong> {tour.sourceNote}
            </p>
          </section>
        </div>

        {/* Sticky Booking Column */}
        <aside id="tour-booking-form" className="scroll-mt-24 lg:col-span-5">
          <div className="sticky top-24 space-y-4">
            <BookingForm tour={tour} lang={lang} siteSettings={safeSettings} />

            <div className="rounded-xl border border-black/10 bg-white p-4 space-y-2.5">
              <a
                href={safeTelegramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0A0A0B] px-4 py-2.5 text-xs font-semibold text-[#DFC389] transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t.tour.telegramBtn}</span>
              </a>
              <a
                href={safePhoneHref}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-black/15 px-4 py-2.5 text-xs font-semibold tabular-nums text-[#111113] transition-colors hover:border-[#0A0A0B]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>{t.tour.callBtn} ({safeSettings.phoneDisplay})</span>
              </a>
              {safeSettings.whatsappNumber && (
                <a
                  href={`https://wa.me/${safeSettings.whatsappNumber.replace(/\D/g, '')}?text=${prefilledNote}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-black/15 px-4 py-2.5 text-xs font-semibold text-[#111113] transition-colors hover:border-[#0A0A0B]"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>{t.tour.whatsappBtn}</span>
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
