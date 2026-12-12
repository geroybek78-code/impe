import { Clock, MapPin, Phone, PhoneCall, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BookingForm } from '../components/BookingForm.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchBookingToursSelector } from '../lib/api.ts';
import { getCachedSeedTours } from '../shared/catalog.ts';
import type { Language, SiteSettings, Tour } from '../shared/types.ts';
import {
  DEFAULT_SITE_SETTINGS,
  isSafeExternalUrl,
  isSafeTelHref,
  normalizeSiteSettings,
} from '../shared/validation.ts';

interface ContactPageProps {
  lang: Language;
  siteSettings?: SiteSettings;
  syncVersion?: number;
}

export function ContactPage({
  lang,
  siteSettings = DEFAULT_SITE_SETTINGS,
  syncVersion = 0,
}: ContactPageProps) {
  const safeSettings = useMemo(() => normalizeSiteSettings(siteSettings), [siteSettings]);
  const t = TRANSLATIONS[lang];
  const [tours, setTours] = useState<Tour[]>(() => getCachedSeedTours());
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoadError('');
    fetchBookingToursSelector()
      .then((items) => {
        if (!cancelled) setTours(items);
      })
      .catch((err) => {
        if (!cancelled) setLoadError((err as Error).message || 'Failed to load tours');
      });
    return () => {
      cancelled = true;
    };
  }, [syncVersion]);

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
    <main className="mx-auto max-w-[1320px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.pages.contactPageTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[#55555D]">{t.pages.contactPageSubtitle}</p>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl bg-[#0A0A0B] p-6 text-[#FAF9F6] space-y-5">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold text-[#DFC389]">
                <MapPin className="h-4 w-4" />
                <span>{t.contact.officeLabel}</span>
              </p>
              <p className="mt-1.5 text-sm text-[#E2DFD7]">{officeAddress}</p>
            </div>
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold text-[#DFC389]">
                <Clock className="h-4 w-4" />
                <span>{t.contact.hoursLabel}</span>
              </p>
              <p className="mt-1.5 text-sm text-[#E2DFD7]">{workingHours}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#DFC389]">{t.contact.channelsLabel}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#B5B3AD]">{t.contact.channelsNote}</p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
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
                <Phone className="h-4 w-4" />
                <span>{t.booking.callPhoneBtn} ({safeSettings.phoneDisplay})</span>
              </a>
              {safeSettings.whatsappNumber && (
                <a
                  href={`https://wa.me/${safeSettings.whatsappNumber.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 px-5 py-3 text-xs font-semibold text-white transition-colors hover:border-[#C8A45D] hover:text-[#DFC389]"
                >
                  <PhoneCall className="h-4 w-4" />
                  <span>{t.tour.whatsappBtn}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {loadError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
              {loadError}
            </div>
          )}
          <BookingForm toursList={tours} lang={lang} siteSettings={safeSettings} />
        </div>
      </div>
    </main>
  );
}
