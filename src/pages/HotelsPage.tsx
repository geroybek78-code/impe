import { Building2, ExternalLink, MapPin, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchHotels } from '../lib/api.ts';
import type { Hotel, Language } from '../shared/types.ts';
import { asArray, isSafeExternalUrl, isSafeImageSrc, resolvePublicAssetUrl } from '../shared/validation.ts';

interface HotelsPageProps {
  lang: Language;
  syncVersion?: number;
  onNavigate: (path: string) => void;
}

export function HotelsPage({ lang, syncVersion = 0, onNavigate }: HotelsPageProps) {
  const t = TRANSLATIONS[lang];
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [search, setSearch] = useState('');
  const [stars, setStars] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchHotels()
      .then((res) => {
        if (!cancelled) setHotels(asArray(res));
      })
      .catch((err) => {
        if (!cancelled) setLoadError((err as Error).message || 'Failed to load hotels');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [syncVersion]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return asArray(hotels).filter((h) => {
      if (stars && h.stars !== Number(stars)) return false;
      if (!q) return true;
      return `${h.name} ${h.country} ${h.city} ${h.location}`.toLowerCase().includes(q);
    });
  }, [hotels, search, stars]);

  const getDescription = (h: Hotel) => {
    if (lang === 'ru') return h.descriptionRu || h.descriptionUz;
    if (lang === 'en') return h.descriptionEn || h.descriptionUz;
    return h.descriptionUz || h.descriptionEn;
  };

  return (
    <main className="mx-auto max-w-[1320px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.pages.hotelsTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[#55555D]">{t.pages.hotelsSubtitle}</p>
        <p className="mt-3 rounded-lg border border-[#C8A45D]/40 bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#6B6A66]">
          {t.demoBanner}
        </p>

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
            value={stars}
            onChange={(e) => setStars(e.target.value)}
            aria-label={t.catalog.filterStars}
            className="w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm text-[#111113]"
          >
            <option value="">{t.hero.anyStars}</option>
            <option value="5">5 ★ Luxury</option>
            <option value="4">4 ★ Premium</option>
            <option value="3">3 ★ Select</option>
          </select>
        </div>
      </header>

      {loadError && (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-xl border border-black/10 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-black/10 bg-white p-10 text-center text-sm text-[#55555D]">
          {t.pages.hotelsEmpty}
        </div>
      ) : (
        <div className="luxury-3d-stage mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((hotel) => {
            const safePhotos = asArray<string>(hotel.photos);
            const cover = safePhotos.find((p) => isSafeImageSrc(p));
            const safeSite =
              hotel.officialWebsite && isSafeExternalUrl(hotel.officialWebsite)
                ? hotel.officialWebsite
                : '';

            return (
              <article
                key={hotel.id}
                className="luxury-3d-card flex flex-col overflow-hidden rounded-xl border border-black/10 bg-white"
              >
                {cover ? (
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#141417]">
                    <img
                      src={resolvePublicAssetUrl(cover)}
                      alt={hotel.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[16/10] w-full flex-col justify-between bg-[#0A0A0B] p-5 text-[#FAF9F6]">
                    <div className="flex items-center justify-between text-xs text-[#DFC389]">
                      <span className="font-mono">{hotel.country}</span>
                      <span>{'★'.repeat(hotel.stars)}</span>
                    </div>
                    <Building2 className="h-8 w-8 text-[#C8A45D]/70" />
                    <p className="text-xs text-[#B5B3AD]">{t.tour.photoPendingTitle}</p>
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B6A66]">
                      <span>
                        {hotel.city}, {hotel.country} · {'★'.repeat(hotel.stars)}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-xl font-semibold text-[#111113]">
                      {hotel.name}
                    </h2>

                    <p className="mt-1 flex items-center gap-1 text-xs text-[#6B6A66]">
                      <MapPin className="h-3.5 w-3.5 text-[#9D7B38]" />
                      <span>{hotel.location}</span>
                    </p>

                    {getDescription(hotel) && (
                      <p className="mt-3 text-xs leading-relaxed text-[#55555D]">
                        {getDescription(hotel)}
                      </p>
                    )}

                    {asArray<string>(hotel.facilities).length > 0 && (
                      <p className="mt-3 text-[11px] text-[#6B6A66]">
                        {asArray<string>(hotel.facilities).slice(0, 4).join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/8 pt-4">
                    {safeSite ? (
                      <a
                        href={safeSite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#9D7B38] hover:underline"
                      >
                        <span>{t.tour.officialSite}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-[#6B6A66]">{t.tour.priceOnRequest}</span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(`/tours?q=${encodeURIComponent(hotel.name)}`)
                      }
                      className="rounded-lg bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
                    >
                      {t.hero.ctaExplore}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
