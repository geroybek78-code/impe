import { ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language, Tour } from '../shared/types.ts';
import { formatPriceLabel, formatSecondaryPriceLabel } from '../shared/validation.ts';
import { HotelMediaFrame } from './HotelMediaFrame.tsx';

interface TourCardProps {
  tour: Tour;
  lang: Language;
  onOpen: (tour: Tour, hash?: string) => void;
}

export function TourCard({ tour, lang, onOpen }: TourCardProps) {
  const t = TRANSLATIONS[lang];
  const priceText = formatPriceLabel(tour, lang);
  const secondaryPrice = formatSecondaryPriceLabel(tour);
  const isVerified = tour.verificationStatus === 'verified';

  return (
    <article className="luxury-3d-stage group flex flex-col">
      <div className="luxury-3d-card flex flex-1 flex-col overflow-hidden rounded-xl border border-black/10 bg-white">
        <a
          href={`/tours/${tour.slug}`}
          onClick={(e) => {
            e.preventDefault();
            onOpen(tour);
          }}
          className="block focus-visible:outline-2 focus-visible:outline-[#C8A45D]"
        >
          <HotelMediaFrame tour={tour} lang={lang} />
        </a>

        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6A66]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium text-[#111113]">{tour.country}</span>
                <span aria-hidden="true">·</span>
                <span>{tour.destination}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {tour.durationNights} {t.tour.nights}
                </span>
              </div>
            </div>

            <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#111113]">
              <a
                href={`/tours/${tour.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpen(tour);
                }}
                className="hover:text-[#9D7B38] transition-colors"
              >
                {tour.hotelName}
              </a>
            </h3>

            {tour.title && tour.title !== `${tour.hotelName} — ${tour.destination}` && (
              <p className="mt-0.5 text-xs text-[#55555D] line-clamp-1">{tour.title}</p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B6A66]">
              <span>{tour.mealPlan}</span>
              <span aria-hidden="true">·</span>
              <span>{tour.departureCity}</span>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  isVerified ? 'text-[#15803D]' : 'text-[#9D7B38]'
                }`}
              >
                {isVerified ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                {isVerified ? t.tour.verified : t.tour.notVerified}
              </span>
            </div>

            {tour.availablePlaces !== null && tour.availablePlaces !== undefined && (
              <p className="mt-2 font-mono text-[11px] tabular-nums text-[#55555D]">
                {t.tour.availablePlacesLabel}: <strong className="text-[#111113]">{tour.availablePlaces}</strong>
              </p>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/8 pt-4">
            <div>
              <p className="font-mono text-sm font-semibold tabular-nums text-[#111113]">
                {priceText}
              </p>
              {secondaryPrice && (
                <p className="font-mono text-[11px] tabular-nums text-[#6B6A66]">
                  {secondaryPrice}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpen(tour, '#tour-booking-form')}
              aria-label={`${t.tour.bookTour}: ${tour.hotelName}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#C8A45D] hover:text-[#0A0A0B] whitespace-nowrap shrink-0"
            >
              <span>{t.tour.bookTour}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
