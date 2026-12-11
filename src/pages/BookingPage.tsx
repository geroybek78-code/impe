import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BookingForm } from '../components/BookingForm.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchTourById, fetchTours } from '../lib/api.ts';
import type { Language, SiteSettings, Tour } from '../shared/types.ts';
import { asArray, DEFAULT_SITE_SETTINGS, normalizeSiteSettings } from '../shared/validation.ts';

interface BookingPageProps {
  lang: Language;
  initialQueryString: string;
  siteSettings?: SiteSettings;
  syncVersion?: number;
}

export function BookingPage({
  lang,
  initialQueryString,
  siteSettings = DEFAULT_SITE_SETTINGS,
  syncVersion = 0,
}: BookingPageProps) {
  const safeSettings = normalizeSiteSettings(siteSettings);
  const t = TRANSLATIONS[lang];
  const [tours, setTours] = useState<Tour[]>([]);
  const [preselectedTour, setPreselectedTour] = useState<Tour | undefined>(undefined);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoadError('');
    const params = new URLSearchParams(initialQueryString);
    const tourParam = params.get('tourId') || params.get('tour');
    if (tourParam) {
      fetchTourById(tourParam)
        .then((loaded) => {
          if (!cancelled) setPreselectedTour(loaded);
        })
        .catch(() => {
          if (!cancelled) setPreselectedTour(undefined);
        });
    } else {
      setPreselectedTour(undefined);
    }

    fetchTours({ limit: 50 })
      .then((res) => {
        if (!cancelled) setTours(asArray(res?.items));
      })
      .catch((err) => {
        if (!cancelled) setLoadError((err as Error).message || 'Failed to load tours');
      });
    return () => {
      cancelled = true;
    };
  }, [initialQueryString, syncVersion]);

  return (
    <main className="mx-auto max-w-[1120px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.pages.bookingPageTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#55555D]">{t.pages.bookingPageSubtitle}</p>
      </header>

      {loadError && (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
          {loadError}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <BookingForm
            tour={preselectedTour}
            toursList={tours}
            lang={lang}
            siteSettings={safeSettings}
          />
        </div>

        <aside className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-black/10 bg-white p-6 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#9D7B38]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111113]">
                  {t.sections.aboutApproachLabel}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#55555D]">
                  {t.booking.successBody}
                </p>
              </div>
            </div>
            <div className="border-t border-black/8 pt-4 text-xs text-[#6B6A66]">
              <p className="font-semibold text-[#111113]">Telegram: @Imperialtravel_Andijon</p>
              <p className="mt-1 font-mono tabular-nums">{safeSettings.phoneDisplay}</p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
