import { ArrowRight, MapPin, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchDestinations } from '../lib/api.ts';
import type { Destination, Language } from '../shared/types.ts';
import { asArray, isSafeImageSrc, resolvePublicAssetUrl } from '../shared/validation.ts';

interface DestinationsPageProps {
  lang: Language;
  syncVersion?: number;
  onNavigate: (path: string) => void;
}

export function DestinationsPage({ lang, syncVersion = 0, onNavigate }: DestinationsPageProps) {
  const t = TRANSLATIONS[lang];
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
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
        if (!cancelled) setLoadError((err as Error).message || 'Failed to load destinations');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [syncVersion]);

  const safeDestinations = useMemo(() => asArray(destinations), [destinations]);

  const countries = useMemo(
    () => Array.from(new Set(safeDestinations.map((d) => d.country).filter(Boolean))).sort(),
    [safeDestinations]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return safeDestinations.filter((d) => {
      if (selectedCountry && d.country !== selectedCountry) return false;
      if (!q) return true;
      return `${d.country} ${d.city} ${d.descriptionUz} ${d.descriptionRu} ${d.descriptionEn}`
        .toLowerCase()
        .includes(q);
    });
  }, [safeDestinations, search, selectedCountry]);

  const getDescription = (d: Destination) => {
    if (lang === 'ru') return d.descriptionRu;
    if (lang === 'en') return d.descriptionEn;
    return d.descriptionUz;
  };

  return (
    <main className="mx-auto max-w-[1320px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.pages.destinationsTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[#55555D]">{t.pages.destinationsSubtitle}</p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B6A66]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              className="w-full rounded-lg border border-black/15 bg-white py-2.5 pl-9 pr-3 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            />
          </div>
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            aria-label={t.catalog.filterCountry}
            className="w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
          >
            <option value="">{t.hero.allCountries}</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </header>

      {loadError && (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-64 animate-pulse rounded-xl border border-black/10 bg-white" />
          ))}
        </div>
      ) : (
        <div className="luxury-3d-stage mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => (
            <a
              key={d.id}
              href={`/tours?country=${encodeURIComponent(d.country)}&destination=${encodeURIComponent(d.city)}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(
                  `/tours?country=${encodeURIComponent(d.country)}&destination=${encodeURIComponent(d.city)}`
                );
              }}
              className="luxury-3d-card group flex flex-col overflow-hidden rounded-xl border border-black/10 bg-white"
            >
              {d.coverImageUrl && isSafeImageSrc(d.coverImageUrl) ? (
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#141417]">
                  <img
                    src={resolvePublicAssetUrl(d.coverImageUrl)}
                    alt={`${d.city}, ${d.country}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
              ) : (
                <div className="flex aspect-[16/10] w-full flex-col justify-end bg-[#0A0A0B] p-5 text-white">
                  <MapPin className="mb-2 h-5 w-5 text-[#C8A45D]" />
                  <p className="font-mono text-xs text-[#DFC389]">{d.country}</p>
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#9D7B38]">
                    <span className="font-semibold">{d.country}</span>
                    <span className="font-mono tabular-nums text-[#6B6A66]">
                      {d.tourCount ?? 0} {t.pages.countriesCountLabel}
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[#111113]">
                    {d.city}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#55555D]">
                    {getDescription(d)}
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
