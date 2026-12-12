import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TourCard } from '../components/TourCard.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchDestinations, fetchTours } from '../lib/api.ts';
import { asArray, normalizePaginatedToursResponse } from '../shared/validation.ts';
import type {
  Destination,
  Language,
  MealPlan,
  PaginatedToursResponse,
  Tour,
  TourSortOption,
  VerificationStatus,
} from '../shared/types.ts';

interface CatalogPageProps {
  lang: Language;
  initialQueryString: string;
  syncVersion?: number;
  onNavigate: (path: string) => void;
}

export function CatalogPage({
  lang,
  initialQueryString,
  syncVersion = 0,
  onNavigate,
}: CatalogPageProps) {
  const t = TRANSLATIONS[lang];
  const initialParams = useMemo(() => new URLSearchParams(initialQueryString), [initialQueryString]);

  const [q, setQ] = useState(initialParams.get('q') || '');
  const [debouncedQ, setDebouncedQ] = useState(initialParams.get('q') || '');
  const [country, setCountry] = useState(initialParams.get('country') || '');
  const [destination, setDestination] = useState(initialParams.get('destination') || '');
  const [stars, setStars] = useState(initialParams.get('stars') || '');
  const [mealPlan, setMealPlan] = useState(initialParams.get('mealPlan') || '');
  const [duration, setDuration] = useState(initialParams.get('duration') || '');
  const [departureDate, setDepartureDate] = useState(initialParams.get('departureDate') || '');
  const [maxPrice, setMaxPrice] = useState(initialParams.get('maxPrice') || '');
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState(initialParams.get('maxPrice') || '');
  const [verificationStatus, setVerificationStatus] = useState(
    initialParams.get('verificationStatus') || ''
  );
  const [sort, setSort] = useState<TourSortOption>(
    (initialParams.get('sort') as TourSortOption) || 'default'
  );
  const [page, setPage] = useState(Number(initialParams.get('page') || 1));

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [data, setData] = useState<PaginatedToursResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const nextQ = initialParams.get('q') || '';
    const nextMaxPrice = initialParams.get('maxPrice') || '';
    setQ(nextQ);
    setDebouncedQ(nextQ);
    setCountry(initialParams.get('country') || '');
    setDestination(initialParams.get('destination') || '');
    setDepartureDate(initialParams.get('departureDate') || '');
    setStars(initialParams.get('stars') || '');
    setMealPlan(initialParams.get('mealPlan') || '');
    setDuration(initialParams.get('duration') || '');
    setMaxPrice(nextMaxPrice);
    setDebouncedMaxPrice(nextMaxPrice);
    setVerificationStatus(initialParams.get('verificationStatus') || '');
    setSort((initialParams.get('sort') as TourSortOption) || 'default');
    setPage(Number(initialParams.get('page') || 1));
  }, [initialParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setDebouncedMaxPrice(maxPrice);
    }, 220);
    return () => clearTimeout(timer);
  }, [q, maxPrice]);

  const [destinationsError, setDestinationsError] = useState('');
  const [toursError, setToursError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchDestinations()
      .then((res) => {
        if (cancelled) return;
        setDestinations(asArray(res));
        setDestinationsError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setDestinationsError((err as Error).message || 'Failed to load destinations');
      });
    return () => {
      cancelled = true;
    };
  }, [syncVersion]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setToursError('');
    fetchTours({
      q: debouncedQ || undefined,
      country: country || undefined,
      destination: destination || undefined,
      stars: stars ? Number(stars) : undefined,
      mealPlan: (mealPlan as MealPlan) || undefined,
      duration: duration ? Number(duration) : undefined,
      departureDate: departureDate || undefined,
      maxPrice: debouncedMaxPrice ? Number(debouncedMaxPrice) : undefined,
      verificationStatus: (verificationStatus as VerificationStatus) || undefined,
      sort,
      page,
      limit: 12,
    })
      .then((res) => {
        if (!cancelled) setData(normalizePaginatedToursResponse(res, 12));
      })
      .catch((err) => {
        if (!cancelled) {
          setData(null);
          setToursError((err as Error).message || 'Failed to load tours');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    debouncedQ,
    country,
    destination,
    stars,
    mealPlan,
    duration,
    departureDate,
    debouncedMaxPrice,
    verificationStatus,
    sort,
    page,
    syncVersion,
  ]);

  const safeDestinations = useMemo(() => asArray(destinations), [destinations]);

  const countries = useMemo(
    () => Array.from(new Set(safeDestinations.map((d) => d.country).filter(Boolean))).sort(),
    [safeDestinations]
  );

  const cityOptions = useMemo(() => {
    const list = country ? safeDestinations.filter((d) => d.country === country) : safeDestinations;
    return list.map((d) => d.city);
  }, [safeDestinations, country]);

  const resetFilters = () => {
    setQ('');
    setDebouncedQ('');
    setCountry('');
    setDestination('');
    setStars('');
    setMealPlan('');
    setDuration('');
    setDepartureDate('');
    setMaxPrice('');
    setDebouncedMaxPrice('');
    setVerificationStatus('');
    setSort('default');
    setPage(1);
  };

  return (
    <main className="mx-auto max-w-[1320px] px-6 py-10 lg:py-14">
      <div className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.catalog.title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[#55555D]">{t.catalog.subtitle}</p>
        <p className="mt-3 rounded-lg border border-[#C8A45D]/40 bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#6B6A66]">
          {t.demoBanner}
        </p>
      </div>

      {/* Filters Panel */}
      <section aria-label="Tour filters" className="mt-8 rounded-xl border border-black/10 bg-white p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="cat-search" className="block text-xs font-medium text-[#55555D]">
              {lang === 'ru' ? 'Поиск' : lang === 'en' ? 'Search' : 'Qidiruv'}
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B6A66]" />
              <input
                id="cat-search"
                type="search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder={t.catalog.searchPlaceholder}
                className="w-full rounded-lg border border-black/15 py-2 pl-9 pr-3 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cat-country" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.filterCountry}
            </label>
            <select
              id="cat-country"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setDestination('');
                setPage(1);
              }}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            >
              <option value="">{t.catalog.all}</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cat-destination" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.filterDestination}
            </label>
            <select
              id="cat-destination"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            >
              <option value="">{t.catalog.all}</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cat-stars" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.filterStars}
            </label>
            <select
              id="cat-stars"
              value={stars}
              onChange={(e) => {
                setStars(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#111113]"
            >
              <option value="">{t.catalog.all}</option>
              <option value="5">5 ★</option>
              <option value="4">4 ★</option>
              <option value="3">3 ★</option>
            </select>
          </div>

          <div>
            <label htmlFor="cat-meal" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.filterMeal}
            </label>
            <select
              id="cat-meal"
              value={mealPlan}
              onChange={(e) => {
                setMealPlan(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#111113]"
            >
              <option value="">{t.catalog.all}</option>
              {['RO', 'BB', 'HB', 'FB', 'AI', 'UAI'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cat-duration" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.filterDuration}
            </label>
            <select
              id="cat-duration"
              value={duration}
              onChange={(e) => {
                setDuration(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#111113]"
            >
              <option value="">{t.catalog.all}</option>
              {[5, 6, 7, 8, 9, 10, 12, 14].map((d) => (
                <option key={d} value={d}>
                  {d} {t.tour.nights}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cat-date" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.filterDate}
            </label>
            <input
              id="cat-date"
              type="date"
              value={departureDate}
              onChange={(e) => {
                setDepartureDate(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#111113]"
            />
          </div>

          <div>
            <label htmlFor="cat-price" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.filterMaxPrice}
            </label>
            <input
              id="cat-price"
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="USD"
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm tabular-nums text-[#111113]"
            />
          </div>

          <div>
            <label htmlFor="cat-verif" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.filterVerification}
            </label>
            <select
              id="cat-verif"
              value={verificationStatus}
              onChange={(e) => {
                setVerificationStatus(e.target.value);
                setPage(1);
              }}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#111113]"
            >
              <option value="">{t.catalog.all}</option>
              <option value="verified">{t.catalog.verifiedOnly}</option>
              <option value="unverified">{t.catalog.unverifiedOnly}</option>
            </select>
          </div>

          <div>
            <label htmlFor="cat-sort" className="block text-xs font-medium text-[#55555D]">
              {t.catalog.sortLabel}
            </label>
            <select
              id="cat-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as TourSortOption);
                setPage(1);
              }}
              className="mt-1 w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-sm text-[#111113]"
            >
              <option value="default">{t.catalog.sortDefault}</option>
              <option value="price_asc">{t.catalog.sortPriceAsc}</option>
              <option value="price_desc">{t.catalog.sortPriceDesc}</option>
              <option value="stars_desc">{t.catalog.sortStars}</option>
              <option value="newest">{t.catalog.sortNewest}</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-black/15 px-3 py-2 text-xs font-semibold text-[#111113] transition-colors hover:bg-black/5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.catalog.resetFilters}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Results Header */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#55555D]">
        <div className="flex items-center gap-3">
          <span>
            {t.catalog.showingResults}:{' '}
            <strong data-testid="catalog-total" className="font-mono tabular-nums text-[#111113]">
              {data?.total ?? 0}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {t.catalog.verifiedCountLabel}:{' '}
            <strong className="font-mono tabular-nums text-[#111113]">
              {data?.verifiedTotal ?? 0}
            </strong>
          </span>
        </div>
        {data && (
          <span className="font-mono tabular-nums">
            {data.page} / {data.totalPages}
          </span>
        )}
      </div>

      {/* Results Grid */}
      {(toursError || destinationsError) && (
        <div
          role="alert"
          data-testid="catalog-load-error"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900"
        >
          {toursError || destinationsError}
        </div>
      )}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-xl border border-black/10 bg-white"
            />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <>
          <div
            data-testid="catalog-grid"
            className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {data.items.map((tour: Tour) => (
              <TourCard
                key={tour.id}
                tour={tour}
                lang={lang}
                onOpen={(item, hash) => onNavigate(`/tours/${item.slug}${hash || ''}`)}
              />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-[#111113] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>{t.catalog.prevPage}</span>
              </button>
              <span className="font-mono text-xs tabular-nums text-[#55555D]">
                {data.page} / {data.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-[#111113] disabled:opacity-40"
              >
                <span>{t.catalog.nextPage}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-8 rounded-xl border border-black/10 bg-white p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-[#111113]">
            {t.catalog.emptyTitle}
          </h2>
          <p className="mt-2 text-sm text-[#55555D]">{t.catalog.emptyBody}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-[#0A0A0B] px-5 py-2.5 text-xs font-semibold text-white"
          >
            {t.catalog.resetFilters}
          </button>
        </div>
      )}
    </main>
  );
}
