import { CheckCircle2, Loader2, Phone, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { submitBooking } from '../lib/api.ts';
import type { Language, PublicBookingConfirmation, SiteSettings, Tour } from '../shared/types.ts';
import {
  asArray,
  buildBookingTelegramShare,
  DEFAULT_SITE_SETTINGS,
  formatPriceLabel,
  isSafeExternalUrl,
  isSafeTelHref,
  localizeBookingFieldErrors,
  normalizeSiteSettings,
  validateBookingInput,
} from '../shared/validation.ts';

interface BookingFormProps {
  tour?: Tour;
  toursList?: Tour[];
  initialCountry?: string;
  lang: Language;
  siteSettings?: SiteSettings;
  onBookingSuccess?: (booking: PublicBookingConfirmation & { confirmationToken?: string }) => void;
}

export function BookingForm({
  tour,
  toursList = [],
  initialCountry = '',
  lang,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onBookingSuccess,
}: BookingFormProps) {
  const safeSettings = useMemo(() => normalizeSiteSettings(siteSettings), [siteSettings]);
  const t = TRANSLATIONS[lang];
  const navigate = useNavigate();

  const availableTours = useMemo(() => {
    if (tour) return [tour];
    return asArray(toursList);
  }, [tour, toursList]);

  const countries = useMemo(
    () => Array.from(new Set(availableTours.map((item) => item.country).filter(Boolean))).sort(),
    [availableTours]
  );

  const initialDates = asArray<string>(tour?.availableDates);
  const [selectedCountry, setSelectedCountry] = useState(tour?.country || initialCountry || '');
  const [selectedTourId, setSelectedTourId] = useState(tour?.id || availableTours[0]?.id || '');
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [adultsCount, setAdultsCount] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);
  const [departureDate, setDepartureDate] = useState(
    tour?.departureDate || initialDates[0] || ''
  );
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<
    (PublicBookingConfirmation & {
      confirmationToken?: string;
      telegramShareUrl?: string;
    }) | null
  >(null);

  const filteredTours = useMemo(() => {
    if (!selectedCountry) return availableTours;
    return availableTours.filter((item) => item.country === selectedCountry);
  }, [availableTours, selectedCountry]);

  useEffect(() => {
    if (!tour && initialCountry) {
      setSelectedCountry(initialCountry);
    }
  }, [tour, initialCountry]);

  useEffect(() => {
    if (tour) {
      const tourDates = asArray<string>(tour.availableDates);
      setSelectedCountry(tour.country);
      setSelectedTourId(tour.id);
      if (tour.departureDate || tourDates[0]) {
        setDepartureDate(tour.departureDate || tourDates[0] || '');
      }
      return;
    }
    if (filteredTours.length > 0 && !filteredTours.some((item) => item.id === selectedTourId)) {
      setSelectedTourId(filteredTours[0].id);
    }
  }, [tour, filteredTours, selectedTourId]);

  const activeTour = useMemo(
    () => tour || availableTours.find((item) => item.id === selectedTourId) || availableTours[0],
    [tour, availableTours, selectedTourId]
  );

  const safeTelegramUrl = isSafeExternalUrl(safeSettings.telegramUrl)
    ? safeSettings.telegramUrl
    : DEFAULT_SITE_SETTINGS.telegramUrl;
  const safePhoneHref = isSafeTelHref(safeSettings.phoneHref)
    ? safeSettings.phoneHref
    : DEFAULT_SITE_SETTINGS.phoneHref;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const targetTourId = activeTour?.id || selectedTourId;
    const check = validateBookingInput({
      tourId: targetTourId,
      countrySnapshot: activeTour?.country || selectedCountry,
      hotelSnapshot: activeTour?.hotelName || '',
      customerName,
      phoneNumber,
      customerEmail,
      adultsCount,
      childrenCount,
      departureDate,
      message,
    });

    if (!check.ok || !check.data) {
      setFieldErrors(localizeBookingFieldErrors(check.errors, lang));
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const created = await submitBooking(check.data);
      const telegramShare = buildBookingTelegramShare(safeTelegramUrl, {
        bookingCode: created.bookingCode,
        tourId: created.tourId || targetTourId,
        hotelName: activeTour?.hotelName || created.hotelSnapshot,
        country: activeTour?.country || created.countrySnapshot,
        destination: activeTour?.destination,
        departureDate: check.data.departureDate,
        adultsCount: check.data.adultsCount,
        childrenCount: check.data.childrenCount,
        customerName: check.data.customerName,
        phoneNumber: check.data.phoneNumber,
        customerEmail: check.data.customerEmail,
        message: check.data.message,
        lang,
      });

      setCustomerName('');
      setPhoneNumber('');
      setCustomerEmail('');
      setMessage('');

      if (typeof document !== 'undefined') {
        const anchor = document.createElement('a');
        anchor.href = telegramShare.url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      }

      if (onBookingSuccess) {
        onBookingSuccess(created);
      } else {
        setConfirmed({ ...created, telegramShareUrl: telegramShare.url });
        navigate(`/booking/confirmed/${encodeURIComponent(created.bookingCode)}`, {
          state: {
            booking: created,
            confirmationToken: created.confirmationToken,
            telegramShareUrl: telegramShare.url,
            telegramMessageText: telegramShare.text,
          },
        });
      }
    } catch (err) {
      const typed = err as Error & { fieldErrors?: Record<string, string> };
      if (typed.fieldErrors) {
        setFieldErrors(localizeBookingFieldErrors(typed.fieldErrors, lang));
      }
      setSubmitError(typed.message || 'Booking request failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div
        data-testid="booking-confirmation"
        className="rounded-xl border border-[#C8A45D]/40 bg-[#0A0A0B] p-6 text-[#FAF9F6]"
      >
        <div className="flex items-center gap-3 text-[#DFC389]">
          <CheckCircle2 className="h-6 w-6 shrink-0" />
          <h3 className="font-display text-xl font-semibold">{t.booking.successTitle}</h3>
        </div>
        <div className="mt-4 rounded-lg border border-white/15 bg-white/5 p-4">
          <p className="text-xs uppercase tracking-wider text-[#B5B3AD]">{t.booking.successCode}</p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#DFC389]">
            {confirmed.bookingCode}
          </p>
          <p className="mt-2 text-xs text-[#D6D3CC]">{confirmed.tourTitleSnapshot}</p>
          <p className="mt-1 text-xs text-[#B5B3AD] tabular-nums">
            {t.booking.adultsCount}: {confirmed.adultsCount} · {t.booking.childrenCount}: {confirmed.childrenCount} · {confirmed.departureDate}
          </p>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#FAF9F6]">{t.booking.successBody}</p>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href={confirmed.telegramShareUrl || safeTelegramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-4 py-3 text-xs font-semibold text-[#0A0A0B] transition-colors hover:bg-[#DFC389]"
          >
            <Send className="h-4 w-4" />
            <span>{t.booking.contactTelegramBtn}</span>
          </a>
          <a
            href={safePhoneHref}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 py-3 text-xs font-semibold text-white transition-colors hover:border-[#C8A45D] hover:text-[#DFC389]"
          >
            <Phone className="h-4 w-4" />
            <span>{t.booking.callPhoneBtn} ({safeSettings.phoneDisplay})</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => setConfirmed(null)}
          className="mt-4 w-full rounded-lg border border-white/15 px-4 py-2.5 text-xs font-semibold text-[#D6D3CC] transition-colors hover:border-[#C8A45D] hover:text-[#DFC389]"
        >
          {t.booking.newBooking}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-black/10 bg-white p-6"
    >
      <h3 className="font-display text-xl font-semibold text-[#111113]">{t.booking.title}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[#6B6A66]">{t.booking.subtitle}</p>

      {tour ? (
        <div className="mt-4 rounded-lg border border-black/10 bg-[#FAF9F6] p-3.5 text-xs">
          <p className="text-[#6B6A66]">{t.booking.selectedTour}</p>
          <p className="mt-0.5 font-semibold text-[#111113]">
            {tour.id} · {tour.hotelName} ({tour.country})
          </p>
          <p className="mt-1 font-mono text-[#9D7B38] tabular-nums">
            {formatPriceLabel(tour, lang)}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-country" className="block text-xs font-medium text-[#111113]">
              {t.booking.countryLabel}
            </label>
            <select
              id="booking-country"
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            >
              <option value="">{t.hero.allCountries}</option>
              {countries.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="booking-tour-select" className="block text-xs font-medium text-[#111113]">
              {t.booking.selectTourLabel}
            </label>
            <select
              id="booking-tour-select"
              value={selectedTourId}
              onChange={(e) => setSelectedTourId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            >
              {filteredTours.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} · {item.destination} — {item.hotelName}
                </option>
              ))}
            </select>
          </div>
          {fieldErrors.tourId && (
            <p className="sm:col-span-2 text-xs text-red-700">{fieldErrors.tourId}</p>
          )}
        </div>
      )}

      <div className="mt-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-name" className="block text-xs font-medium text-[#111113]">
              {t.booking.customerName}
            </label>
            <input
              id="booking-name"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t.booking.customerNamePlaceholder}
              className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            />
            {fieldErrors.customerName && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.customerName}</p>
            )}
          </div>

          <div>
            <label htmlFor="booking-email" className="block text-xs font-medium text-[#111113]">
              {t.booking.customerEmail}
            </label>
            <input
              id="booking-email"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder={t.booking.emailPlaceholder}
              className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            />
            {fieldErrors.customerEmail && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.customerEmail}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-phone" className="block text-xs font-medium text-[#111113]">
              {t.booking.phoneNumber}
            </label>
            <input
              id="booking-phone"
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder={t.booking.phonePlaceholder}
              className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            />
            {fieldErrors.phoneNumber && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.phoneNumber}</p>
            )}
          </div>

          <div>
            <label htmlFor="booking-date" className="block text-xs font-medium text-[#111113]">
              {t.booking.departureDate}
            </label>
            <input
              id="booking-date"
              type="date"
              required
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            />
            {fieldErrors.departureDate && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.departureDate}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-adults" className="block text-xs font-medium text-[#111113]">
              {t.booking.adultsCount}
            </label>
            <input
              id="booking-adults"
              type="number"
              min={1}
              max={20}
              required
              value={adultsCount}
              onChange={(e) => setAdultsCount(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            />
            {fieldErrors.adultsCount && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.adultsCount}</p>
            )}
          </div>

          <div>
            <label htmlFor="booking-children" className="block text-xs font-medium text-[#111113]">
              {t.booking.childrenCount}
            </label>
            <input
              id="booking-children"
              type="number"
              min={0}
              max={15}
              value={childrenCount}
              onChange={(e) => setChildrenCount(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#111113] focus:border-[#C8A45D] focus:outline-none"
            />
            {fieldErrors.childrenCount && (
              <p className="mt-1 text-xs text-red-700">{fieldErrors.childrenCount}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="booking-message" className="block text-xs font-medium text-[#111113]">
            {t.booking.message}
          </label>
          <textarea
            id="booking-message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t.booking.messagePlaceholder}
            className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-sm text-[#111113] focus:border-[#C8A45D] focus:outline-none"
          />
        </div>

        {submitError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {submitError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting || !activeTour}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0A0A0B] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isSubmitting ? t.booking.submitting : t.booking.submit}</span>
        </button>
      </div>
    </form>
  );
}
