import { ShieldCheck, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchApprovedReviews, submitReview } from '../lib/api.ts';
import type { Language, Review } from '../shared/types.ts';
import { asArray, isSafeImageSrc, resolvePublicAssetUrl } from '../shared/validation.ts';

interface ReviewsPageProps {
  lang: Language;
  syncVersion?: number;
}

export function ReviewsPage({ lang, syncVersion = 0 }: ReviewsPageProps) {
  const t = TRANSLATIONS[lang];
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingCode, setBookingCode] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchApprovedReviews()
      .then((res) => {
        if (!cancelled) setReviews(asArray(res));
      })
      .catch((err) => {
        if (!cancelled) setLoadError((err as Error).message || 'Failed to load reviews');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [syncVersion]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await submitReview({
        bookingCode,
        tourId: 'IMP-001',
        authorName,
        rating,
        comment,
      });
      setSuccess(res.message);
      setBookingCode('');
      setAuthorName('');
      setComment('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <main className="mx-auto max-w-[1320px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.pages.reviewsPageTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[#55555D]">{t.pages.reviewsPageSubtitle}</p>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="lg:col-span-7">
          {loadError && (
            <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
              {loadError}
            </div>
          )}
          {loading ? (
            <div className="h-56 animate-pulse rounded-xl border border-black/10 bg-white" />
          ) : reviews.length === 0 ? (
            <div className="space-y-6">
              <div className="rounded-xl border border-black/10 bg-white p-8">
                <div className="flex items-start gap-4">
                  <ShieldCheck className="h-6 w-6 shrink-0 text-[#9D7B38]" />
                  <div>
                    <h2 className="text-base font-semibold text-[#111113]">{t.reviews.emptyTitle}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#55555D]">
                      {t.reviews.emptyBody}
                    </p>
                  </div>
                </div>
              </div>

              <article className="rounded-xl border border-dashed border-[#C8A45D]/60 bg-white/80 p-6">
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
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-black/10 bg-white"
                >
                  {rev.photoUrl && isSafeImageSrc(rev.photoUrl) && (
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#141417]">
                      <img src={resolvePublicAssetUrl(rev.photoUrl)} alt={rev.authorName} className="h-full w-full object-cover" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-5">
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
                    <div className="mt-4 border-t border-black/8 pt-3 text-xs">
                      <p className="font-semibold text-[#111113]">{rev.authorName}</p>
                      {rev.destinationNote && (
                        <p className="text-[#6B6A66]">{rev.destinationNote}</p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="rounded-xl border border-black/10 bg-white p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#111113]">
              {t.reviews.leaveReviewBtn}
            </h2>
            <div>
              <label htmlFor="reviews-code" className="block text-xs font-medium text-[#111113]">
                {t.reviews.bookingCodeLabel}
              </label>
              <input
                id="reviews-code"
                type="text"
                required
                value={bookingCode}
                onChange={(e) => setBookingCode(e.target.value)}
                placeholder="BK-XXXXXX"
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm font-mono uppercase"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reviews-author" className="block text-xs font-medium text-[#111113]">
                  {t.reviews.authorLabel}
                </label>
                <input
                  id="reviews-author"
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="reviews-rating" className="block text-xs font-medium text-[#111113]">
                  {t.reviews.ratingLabel}
                </label>
                <select
                  id="reviews-rating"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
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
            <div>
              <label htmlFor="reviews-comment" className="block text-xs font-medium text-[#111113]">
                {t.reviews.commentLabel}
              </label>
              <textarea
                id="reviews-comment"
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-sm"
              />
            </div>
            {error && <p className="text-xs text-red-700">{error}</p>}
            {success && <p className="text-xs text-emerald-800">{success}</p>}
            <button
              type="submit"
              className="w-full rounded-lg bg-[#0A0A0B] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
            >
              {t.reviews.submitReview}
            </button>
          </form>
        </aside>
      </div>
    </main>
  );
}
