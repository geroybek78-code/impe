import { ArrowLeft, Check, CheckCircle2, Copy, Lock, Phone, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchBookingConfirmation } from '../lib/api.ts';
import type { Language, PublicBookingConfirmation, SiteSettings } from '../shared/types.ts';
import {
  DEFAULT_SITE_SETTINGS,
  isSafeExternalUrl,
  isSafeTelHref,
  normalizeSiteSettings,
} from '../shared/validation.ts';

interface BookingConfirmedPageProps {
  lang: Language;
  siteSettings?: SiteSettings;
  onNavigate: (path: string) => void;
}

interface ConfirmationNavState {
  booking?: PublicBookingConfirmation & {
    confirmationToken?: string;
    confirmationTokenExpiresAt?: string | null;
  };
  confirmationToken?: string;
  telegramShareUrl?: string;
  telegramMessageText?: string;
}

export function BookingConfirmedPage({
  lang,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onNavigate,
}: BookingConfirmedPageProps) {
  const safeSettings = useMemo(() => normalizeSiteSettings(siteSettings), [siteSettings]);
  const t = TRANSLATIONS[lang];
  const { code = '' } = useParams<{ code: string }>();
  const location = useLocation();
  const navState = (location.state as ConfirmationNavState | null) || null;
  const stateBooking = navState?.booking;
  const oneTimeToken =
    navState?.confirmationToken || stateBooking?.confirmationToken || '';
  const stateTelegramUrl =
    navState?.telegramShareUrl && isSafeExternalUrl(navState.telegramShareUrl)
      ? navState.telegramShareUrl
      : '';
  const stateTelegramText = navState?.telegramMessageText || '';

  const [booking, setBooking] = useState<PublicBookingConfirmation | null>(
    stateBooking && stateBooking.bookingCode === code.toUpperCase() ? stateBooking : null
  );
  const [lookupCode, setLookupCode] = useState(code.toUpperCase());
  const [lookupToken, setLookupToken] = useState('');
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const normalizedCode = code.toUpperCase();
    setLookupCode(normalizedCode);
    if (stateBooking && stateBooking.bookingCode === normalizedCode) {
      setBooking(stateBooking);
      setError('');
    } else {
      setBooking(null);
    }
  }, [code, stateBooking]);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCode = lookupCode.trim().toUpperCase();
    const targetToken = lookupToken.trim();
    if (!targetCode || !targetToken) {
      setError(
        lang === 'ru'
          ? 'Укажите код бронирования и токен подтверждения.'
          : lang === 'en'
            ? 'Please enter both the booking code and confirmation token.'
            : 'Bron kodi va tasdiqlash tokenini kiriting.'
      );
      return;
    }
    setLoading(true);
    setError('');
    try {
      const loaded = await fetchBookingConfirmation(targetCode, targetToken);
      setBooking(loaded);
    } catch (err) {
      setBooking(null);
      setError((err as Error).message || 'Booking confirmation not found');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyToken = async () => {
    if (!oneTimeToken) return;
    try {
      await navigator.clipboard.writeText(oneTimeToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 1800);
    } catch {
      // Ignore clipboard permission errors in embedded frames
    }
  };

  const handleCopyMessage = async () => {
    if (!stateTelegramText) return;
    try {
      await navigator.clipboard.writeText(stateTelegramText);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 1800);
    } catch {
      // Ignore clipboard permission errors in embedded frames
    }
  };

  const safeTelegramUrl = stateTelegramUrl
    ? stateTelegramUrl
    : isSafeExternalUrl(safeSettings.telegramUrl)
      ? safeSettings.telegramUrl
      : DEFAULT_SITE_SETTINGS.telegramUrl;
  const safePhoneHref = isSafeTelHref(safeSettings.phoneHref)
    ? safeSettings.phoneHref
    : DEFAULT_SITE_SETTINGS.phoneHref;

  const verifyHeading =
    lang === 'ru'
      ? 'Проверка статуса бронирования'
      : lang === 'en'
        ? 'Verify Booking Confirmation'
        : 'Bron holatini xavfsiz tekshirish';
  const verifyDescription =
    lang === 'ru'
      ? 'В целях безопасности персональных данных токен подтверждения не передаётся в URL. Введите код и секретный токен, выданные при оформлении заявки.'
      : lang === 'en'
        ? 'For privacy protection, confirmation tokens are never stored in the URL. Enter the booking code and private token issued after submitting your request.'
        : "Shaxsiy ma'lumotlarni himoyalash maqsadida tasdiqlash tokeni URL manzilida saqlanmaydi. Arizadan so'ng berilgan bron kodi va maxfiy tokenni kiriting.";

  return (
    <main className="mx-auto max-w-[820px] px-6 py-14 lg:py-20">
      {!booking ? (
        <section
          data-testid="booking-confirmed-lookup"
          className="rounded-2xl border border-black/10 bg-white p-8"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FAF9F6] text-[#9D7B38]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-center font-display text-2xl font-semibold text-[#111113]">
            {verifyHeading}
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-center text-xs leading-relaxed text-[#55555D]">
            {verifyDescription}
          </p>

          <form onSubmit={handleVerifySubmit} className="mx-auto mt-6 max-w-md space-y-4">
            <div>
              <label htmlFor="verify-code" className="block text-xs font-medium text-[#111113]">
                {t.booking.successCode}
              </label>
              <input
                id="verify-code"
                type="text"
                required
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                placeholder="BK-XXXXXXXX"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-black/15 px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="verify-token" className="block text-xs font-medium text-[#111113]">
                {lang === 'ru'
                  ? 'Токен подтверждения'
                  : lang === 'en'
                    ? 'Confirmation Token'
                    : 'Tasdiqlash tokeni'}
              </label>
              <input
                id="verify-token"
                type="password"
                required
                autoComplete="off"
                value={lookupToken}
                onChange={(e) => setLookupToken(e.target.value)}
                placeholder="••••••••••••••••••••"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-black/15 px-3.5 py-2.5 font-mono text-sm focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                data-testid="booking-confirmed-error"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="min-h-[46px] w-full rounded-lg bg-[#0A0A0B] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
            >
              {loading
                ? '...'
                : lang === 'ru'
                  ? 'Проверить бронирование'
                  : lang === 'en'
                    ? 'Verify Booking'
                    : 'Bronni tekshirish'}
            </button>
          </form>

          <div className="mt-6 flex justify-center gap-3 border-t border-black/10 pt-5">
            <button
              type="button"
              onClick={() => onNavigate('/tours')}
              className="rounded-lg border border-black/15 px-5 py-2.5 text-xs font-semibold text-[#111113]"
            >
              {t.pages.confirmedBackCatalog}
            </button>
          </div>
        </section>
      ) : (
        <section
          data-testid="booking-confirmed-page"
          className="rounded-2xl border border-[#C8A45D]/40 bg-[#0A0A0B] p-8 text-[#FAF9F6] sm:p-10"
        >
          <div className="flex items-center gap-3 text-[#DFC389]">
            <CheckCircle2 className="h-7 w-7 shrink-0" />
            <div>
              <h1 className="font-display text-2xl font-semibold sm:text-3xl">
                {t.pages.confirmedTitle}
              </h1>
              <p className="mt-1 text-xs text-[#B5B3AD]">{t.pages.confirmedSubtitle}</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-white/15 bg-white/5 p-6">
            <p className="text-xs uppercase tracking-wider text-[#B5B3AD]">
              {t.booking.successCode}
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#DFC389]">
              {booking.bookingCode || code}
            </p>

            {oneTimeToken && (
              <div
                data-testid="booking-one-time-token"
                className="mt-4 rounded-lg border border-[#C8A45D]/40 bg-black/40 p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#DFC389]">
                    {lang === 'ru'
                      ? 'Одноразовый токен для проверки статуса (сохраните):'
                      : lang === 'en'
                        ? 'Private Confirmation Token (save for future lookup):'
                        : 'Holatni tekshirish uchun maxfiy token (saqlab qo‘ying):'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyToken}
                    className="inline-flex items-center gap-1 rounded border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-white hover:border-[#C8A45D]"
                  >
                    {copiedToken ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        <span>OK</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 break-all font-mono text-[11px] text-[#E2DFD7]">
                  {oneTimeToken}
                </p>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-2 text-xs">
              <div>
                <p className="text-[#9C9991]">{t.booking.selectedTour}</p>
                <p className="mt-0.5 font-semibold text-white">{booking.tourTitleSnapshot}</p>
              </div>
              <div>
                <p className="text-[#9C9991]">{t.pages.confirmedStatusLabel}</p>
                <p className="mt-0.5 font-mono uppercase text-[#DFC389]">{booking.status}</p>
              </div>
              <div>
                <p className="text-[#9C9991]">{t.booking.customerName}</p>
                <p className="mt-0.5 text-white">{booking.customerNameMasked}</p>
              </div>
              <div>
                <p className="text-[#9C9991]">{t.booking.departureDate}</p>
                <p className="mt-0.5 font-mono text-white">
                  {booking.departureDate} · {t.booking.adultsCount}: {booking.adultsCount} ·{' '}
                  {t.booking.childrenCount}: {booking.childrenCount}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#E2DFD7]">{t.booking.successBody}</p>

          {stateTelegramText && (
            <div className="mt-4 rounded-xl border border-white/15 bg-black/30 p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#DFC389]">
                  {lang === 'ru'
                    ? 'Готовое сообщение для администратора:'
                    : lang === 'en'
                      ? 'Ready message for admin:'
                      : 'Administratorga yuborish uchun tayyor xabar:'}
                </span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-1 rounded border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-white hover:border-[#C8A45D]"
                >
                  {copiedMessage ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span>OK</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-[12px] leading-relaxed text-[#E2DFD7]">
                {stateTelegramText}
              </pre>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <a
              href={safeTelegramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-5 py-3 text-xs font-semibold text-[#0A0A0B] transition-colors hover:bg-[#DFC389]"
            >
              <Send className="h-4 w-4" />
              <span>
                {stateTelegramUrl
                  ? lang === 'ru'
                    ? 'Открыть Telegram с готовым текстом'
                    : lang === 'en'
                      ? 'Open Telegram with Ready Message'
                      : 'Telegramda tayyor xabarni yuborish'
                  : t.booking.contactTelegramBtn}
              </span>
            </a>
            <a
              href={safePhoneHref}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-3 text-xs font-semibold tabular-nums text-white transition-colors hover:border-[#C8A45D] hover:text-[#DFC389]"
            >
              <Phone className="h-4 w-4" />
              <span>{t.booking.callPhoneBtn} ({safeSettings.phoneDisplay})</span>
            </a>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => onNavigate('/tours')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-[#D6D3CC] hover:border-[#C8A45D] hover:text-[#DFC389]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t.pages.confirmedBackCatalog}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#D6D3CC] hover:text-white"
            >
              {t.pages.confirmedBackHome}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
