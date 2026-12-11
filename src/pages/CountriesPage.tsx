import { ArrowRight, Globe2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchDestinations } from '../lib/api.ts';
import type { Destination, Language } from '../shared/types.ts';
import { asArray, isSafeImageSrc, resolvePublicAssetUrl } from '../shared/validation.ts';

interface CountriesPageProps {
  lang: Language;
  syncVersion?: number;
  onNavigate: (path: string) => void;
}

export function CountriesPage({ lang, syncVersion = 0, onNavigate }: CountriesPageProps) {
  const t = TRANSLATIONS[lang];
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchDestinations()
      .then((res) => {
        if (!cancelled) setDestinations(asArray(res));
      })
      .catch((err) => {
        if (!cancelled) setLoadError((err as Error).message || 'Failed to load countries');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [syncVersion]);

  const countries = useMemo(() => {
    const map = new Map<
      string,
      { country: string; cities: string[]; totalTours: number; coverImage: string | null }
    >();
    for (const d of asArray(destinations)) {
      const existing = map.get(d.country) || {
        country: d.country,
        cities: [],
        totalTours: 0,
        coverImage: null,
      };
      existing.cities.push(d.city);
      existing.totalTours += d.tourCount ?? 0;
      if (!existing.coverImage && d.coverImageUrl && isSafeImageSrc(d.coverImageUrl)) {
        existing.coverImage = d.coverImageUrl;
      }
      map.set(d.country, existing);
    }
    return Array.from(map.values()).sort((a, b) => a.country.localeCompare(b.country));
  }, [destinations]);

  return (
    <main className="mx-auto max-w-[1320px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.pages.countriesTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[#55555D]">{t.pages.countriesSubtitle}</p>
      </header>

      {loadError && (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-56 animate-pulse rounded-xl border border-black/10 bg-white" />
          ))}
        </div>
      ) : (
        <div className="luxury-3d-stage mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {countries.map((item) => (
            <a
              key={item.country}
              href={`/tours?country=${encodeURIComponent(item.country)}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/tours?country=${encodeURIComponent(item.country)}`);
              }}
              className="luxury-3d-card group flex flex-col overflow-hidden rounded-xl border border-black/10 bg-white"
            >
              {item.coverImage ? (
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#141417]">
                  <img
                    src={resolvePublicAssetUrl(item.coverImage)}
                    alt={item.country}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/9] w-full items-center justify-center bg-[#0A0A0B] text-[#DFC389]">
                  <Globe2 className="h-9 w-9 opacity-70" />
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-xl font-semibold text-[#111113]">
                      {item.country}
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-[#9D7B38]">
                      {item.totalTours} {t.pages.countriesCountLabel}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#55555D]">
                    {item.cities.join(' · ')}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-black/8 pt-3 text-xs font-semibold text-[#111113] group-hover:text-[#9D7B38]">
                  <span>{t.hero.ctaExplore}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </main>
  );
}
