import { Calendar, Megaphone, Newspaper } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchNews } from '../lib/api.ts';
import type { Language, NewsCategory, NewsItem } from '../shared/types.ts';
import { asArray, isSafeImageSrc, resolvePublicAssetUrl } from '../shared/validation.ts';

interface NewsPageProps {
  lang: Language;
  syncVersion?: number;
}

export function NewsPage({ lang, syncVersion = 0 }: NewsPageProps) {
  const t = TRANSLATIONS[lang];
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | NewsCategory>('all');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchNews()
      .then((res) => {
        if (!cancelled) setItems(asArray(res));
      })
      .catch((err) => {
        if (!cancelled) setLoadError((err as Error).message || 'Failed to load news');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [syncVersion]);

  const pickTitle = (item: NewsItem) =>
    (lang === 'ru' ? item.titleRu : lang === 'en' ? item.titleEn : item.titleUz) || item.titleUz;
  const pickSummary = (item: NewsItem) =>
    (lang === 'ru' ? item.summaryRu : lang === 'en' ? item.summaryEn : item.summaryUz) ||
    item.summaryUz;
  const pickBody = (item: NewsItem) =>
    (lang === 'ru' ? item.bodyRu : lang === 'en' ? item.bodyEn : item.bodyUz) || item.bodyUz;

  const safeItems = asArray(items);
  const filtered = filterCat === 'all' ? safeItems : safeItems.filter((item) => item.category === filterCat);

  const catLabels = {
    all: t.catalog.all,
    news: lang === 'ru' ? 'Новости' : lang === 'en' ? 'News' : 'Yangiliklar',
    announcement: lang === 'ru' ? 'Объявления' : lang === 'en' ? 'Announcements' : "E'lonlar",
  };

  return (
    <main className="mx-auto max-w-[1320px] px-6 py-12">
      <div className="flex flex-col gap-5 border-b border-black/10 pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#9D7B38]">
            IMPERIYA TRAVEL.UZ
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#111113]">
            {t.pages.newsTitle}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#55555D]">{t.pages.newsSubtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'news', 'announcement'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterCat(key)}
              className={`min-h-[38px] rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                filterCat === key
                  ? 'bg-[#0A0A0B] text-white'
                  : 'border border-black/15 bg-white text-[#55555D] hover:text-[#111113]'
              }`}
            >
              {catLabels[key]}
            </button>
          ))}
        </div>
      </div>

      {loadError && (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 pt-8 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-xl border border-black/10 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-black/10 bg-white p-10 text-center text-sm text-[#55555D]">
          {t.pages.newsEmpty}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white transition-shadow hover:shadow-md"
            >
              {item.imageUrl && isSafeImageSrc(item.imageUrl) && (
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#141417]">
                  <img
                    src={resolvePublicAssetUrl(item.imageUrl)}
                    alt={pickTitle(item)}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0A0A0B] px-2.5 py-1 text-[11px] font-semibold text-[#DFC389]">
                    {item.category === 'announcement' ? (
                      <Megaphone className="h-3 w-3" />
                    ) : (
                      <Newspaper className="h-3 w-3" />
                    )}
                    <span>
                      {item.category === 'announcement' ? catLabels.announcement : catLabels.news}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[#6B6A66]">
                    <Calendar className="h-3.5 w-3.5 text-[#9D7B38]" />
                    {item.publishedAt.slice(0, 10)}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-semibold text-[#111113]">
                  {pickTitle(item)}
                </h2>
                {pickSummary(item) && (
                  <p className="mt-2 text-sm font-medium text-[#3A3A40]">{pickSummary(item)}</p>
                )}
                {pickBody(item) && (
                  <p className="mt-3 text-sm leading-relaxed text-[#55555D]">{pickBody(item)}</p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
