import { z } from 'zod';
import type {
  Destination,
  Hotel,
  HotelPhotoItem,
  Language,
  MealPlan,
  NewsCategory,
  NewsItem,
  Offer,
  PaginatedToursResponse,
  PublicationStatus,
  SiteSettings,
  Tour,
} from './types.ts';

const VALID_MEAL_PLANS = new Set<string>(['RO', 'BB', 'HB', 'FB', 'AI', 'UAI']);
const VALID_CURRENCIES = new Set<string>(['USD', 'EUR', 'UZS']);

export const DEFAULT_TELEGRAM_URL = 'https://t.me/Imperialtravel_Andijon';
export const DEFAULT_PHONE_DISPLAY = '+998 88 999 00 15';
export const DEFAULT_PHONE_HREF = 'tel:+998889990015';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'IMPERIYA TRAVEL.UZ',
  logoUrl: '',
  heroEyebrowUz: "Andijon va Toshkentdan 25+ xalqaro yo'nalish",
  heroEyebrowRu: '25+ международных направлений из Андижана и Ташкента',
  heroEyebrowEn: '25+ international destinations from Uzbekistan',
  heroTitleUz: 'Shaffof shartlar va individual sayohatlar arxitekturasi',
  heroTitleRu: 'Архитектура премиальных путешествий с прозрачными условиями',
  heroTitleEn: 'Bespoke luxury travel built on verified transparency',
  heroSubtitleUz:
    "Har bir mehmonxona paketi alohida passportga ega: narxlar, parvozlar va suratlar faqat rasmiy tasdiqdan so'ng joylanadi.",
  heroSubtitleRu:
    'Каждый турпакет имеет индивидуальный паспорт: цены, перелёты и фото публикуются только после официальной проверки.',
  heroSubtitleEn:
    'Every hotel package carries an individual record: prices, flights, and photos are published only after direct verification.',
  heroImageUrl: '/src/assets/images/hero_luxury_travel_1796466861108.jpg',
  specialBannerUz:
    "Mavsumiy va individual paketlar bo'yicha aniq narxlar administrator tomonidan tasdiqlanadi yoki so'rov asosida hisoblanadi.",
  specialBannerRu:
    'Актуальные тарифы на сезонные и индивидуальные пакеты подтверждаются администратором по официальному запросу.',
  specialBannerEn:
    'Seasonal and bespoke package rates are verified directly by our travel concierge upon inquiry.',
  aboutTitleUz: 'Biz haqimizda — IMPERIYA TRAVEL.UZ',
  aboutTitleRu: 'О нас — IMPERIYA TRAVEL.UZ',
  aboutTitleEn: 'About Us — IMPERIYA TRAVEL.UZ',
  aboutBodyUz:
    "IMPERIYA TRAVEL.UZ — xalqaro dam olish, individual mehmonxona bronlash va shaffof sayohat hamrohligiga ixtisoslashgan sayohat platformasi. Biz mijozlarga soxta narxlar yoki tasdiqlanmagan va'dalar bermaymiz — har bir yo'nalish va mehmonxona sharti hamkorlar bilan tekshiriladi.",
  aboutBodyRu:
    'IMPERIYA TRAVEL.UZ — платформа индивидуального международного туризма и бронирования отелей с прозрачными условиями. Мы не публикуем вымышленные цены — каждое предложение согласуется напрямую с официальными партнёрами.',
  aboutBodyEn:
    'IMPERIYA TRAVEL.UZ is an international travel concierge focused on bespoke hotel bookings and transparent terms. We never display fabricated rates—each package is confirmed directly with hospitality partners.',
  aboutMissionUz:
    "Har bir sayohatchi uchun aniq, halol va qulay marshrut tuzish: mehmonxona tanlashdan tortib qaytish transferigacha shaxsiy nazorat.",
  aboutMissionRu:
    'Создавать честные, продуманные и комфортные маршруты для каждого путешественника с персональным сопровождением.',
  aboutMissionEn:
    'Deliver honest, tailored, and stress-free travel itineraries with dedicated concierge guidance from departure to return.',
  aboutApproachUz:
    "Bron so'rovi yuborilgandan so'ng mutaxassisimiz Telegram yoki telefon orqali siz bilan bog'lanib, joriy narx, xona mavjudligi va to'lov tafsilotlarini kelishadi.",
  aboutApproachRu:
    'После получения заявки наш специалист связывается с вами в Telegram или по телефону для согласования точного тарифа, наличия мест и оплаты.',
  aboutApproachEn:
    'After each booking inquiry, our specialist connects with you via Telegram or phone to verify live availability, pricing, and payment details.',
  aboutImageUrl: '/src/assets/images/dest_swiss_alps_1796466862069.jpg',
  telegramUrl: DEFAULT_TELEGRAM_URL,
  phoneDisplay: DEFAULT_PHONE_DISPLAY,
  phoneHref: DEFAULT_PHONE_HREF,
  whatsappNumber: '',
  instagramUrl: '',
  facebookUrl: '',
  youtubeUrl: '',
  enabledLanguages: ['uz', 'ru', 'en'],
  seoTitleUz: 'IMPERIYA TRAVEL.UZ — Premium Sayohat va Turlar Katalogi',
  seoTitleRu: 'IMPERIYA TRAVEL.UZ — Премиальные туры и отели из Узбекистана',
  seoTitleEn: 'IMPERIYA TRAVEL.UZ — Luxury International Tours & Hotels',
  seoDescriptionUz:
    "Dubay, Turkiya, Maldiv, Yevropa va Osiyo yo'nalishlari bo'yicha individual sayohat paketlari, tasdiqlangan ma'lumotlar va onlayn bron qilish.",
  seoDescriptionRu:
    'Индивидуальные турпакеты в Дубай, Турцию, на Мальдивы, в Европу и Азию с прозрачными условиями и онлайн-бронированием.',
  seoDescriptionEn:
    'Bespoke travel packages to Dubai, Turkey, Maldives, Europe, and Asia with verified details and direct booking concierge.',
  googleAnalyticsId: '',
  gscVerification: '',
  officeAddressUz: "Andijon va Toshkent bo'ylab masofaviy va ofis konsyerj xizmati",
  officeAddressRu: 'Консьерж-сервис и сопровождение клиентов по Андижану и Ташкенту',
  officeAddressEn: 'Dedicated travel concierge service across Andijan and Tashkent',
  workingHoursUz: 'Dushanba – Shanba · 09:00 – 20:00',
  workingHoursRu: 'Понедельник – Суббота · 09:00 – 20:00',
  workingHoursEn: 'Monday – Saturday · 09:00 – 20:00',
  updatedAt: new Date(0).toISOString(),
};

const REQUIRED_NON_EMPTY_SETTINGS_KEYS = new Set<keyof SiteSettings>([
  'siteName',
  'heroEyebrowUz',
  'heroEyebrowRu',
  'heroEyebrowEn',
  'heroTitleUz',
  'heroTitleRu',
  'heroTitleEn',
  'heroSubtitleUz',
  'heroSubtitleRu',
  'heroSubtitleEn',
  'heroImageUrl',
  'specialBannerUz',
  'specialBannerRu',
  'specialBannerEn',
  'aboutTitleUz',
  'aboutTitleRu',
  'aboutTitleEn',
  'aboutBodyUz',
  'aboutBodyRu',
  'aboutBodyEn',
  'aboutMissionUz',
  'aboutMissionRu',
  'aboutMissionEn',
  'aboutApproachUz',
  'aboutApproachRu',
  'aboutApproachEn',
  'aboutImageUrl',
  'telegramUrl',
  'phoneDisplay',
  'phoneHref',
  'officeAddressUz',
  'officeAddressRu',
  'officeAddressEn',
  'workingHoursUz',
  'workingHoursRu',
  'workingHoursEn',
]);

export function normalizeSiteSettings(raw: unknown): SiteSettings {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const result: SiteSettings = {
    ...DEFAULT_SITE_SETTINGS,
    enabledLanguages: [...(DEFAULT_SITE_SETTINGS.enabledLanguages ?? ['uz', 'ru', 'en'])],
  };

  for (const key of Object.keys(DEFAULT_SITE_SETTINGS) as Array<keyof SiteSettings>) {
    if (key === 'enabledLanguages') {
      const langs = Array.isArray(source.enabledLanguages)
        ? source.enabledLanguages.filter(
            (l): l is Language => l === 'uz' || l === 'ru' || l === 'en'
          )
        : [];
      result.enabledLanguages = langs.length > 0 ? langs : ['uz', 'ru', 'en'];
      continue;
    }
    const candidate = source[key];
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim();
      if (REQUIRED_NON_EMPTY_SETTINGS_KEYS.has(key)) {
        (result as unknown as Record<string, unknown>)[key] =
          trimmed || DEFAULT_SITE_SETTINGS[key];
      } else {
        (result as unknown as Record<string, unknown>)[key] = trimmed;
      }
    }
  }

  if (!isSafeExternalUrl(result.telegramUrl)) {
    result.telegramUrl = DEFAULT_SITE_SETTINGS.telegramUrl;
  }
  if (!isSafeTelHref(result.phoneHref)) {
    result.phoneHref = DEFAULT_SITE_SETTINGS.phoneHref;
  }
  if (result.instagramUrl && !isSafeExternalUrl(result.instagramUrl)) {
    result.instagramUrl = '';
  }
  if (result.facebookUrl && !isSafeExternalUrl(result.facebookUrl)) {
    result.facebookUrl = '';
  }
  if (result.youtubeUrl && !isSafeExternalUrl(result.youtubeUrl)) {
    result.youtubeUrl = '';
  }
  if (!isSafeImageSrc(result.heroImageUrl)) {
    result.heroImageUrl = DEFAULT_SITE_SETTINGS.heroImageUrl;
  }
  if (!isSafeImageSrc(result.aboutImageUrl)) {
    result.aboutImageUrl = DEFAULT_SITE_SETTINGS.aboutImageUrl;
  }
  if (result.logoUrl && !isSafeImageSrc(result.logoUrl)) {
    result.logoUrl = '';
  }

  return result;
}

export function asArray<T>(value: readonly T[] | null | undefined): T[];
export function asArray<T = unknown>(value: unknown): T[];
export function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function normalizePaginatedToursResponse(
  raw: unknown,
  fallbackLimit = 12
): PaginatedToursResponse {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const items = Array.isArray(source.items)
    ? source.items.filter((item): item is Tour => Boolean(item && typeof item === 'object'))
    : [];
  const limitNum = Number(source.limit);
  const limit = Number.isFinite(limitNum) && limitNum > 0 ? Math.floor(limitNum) : fallbackLimit;
  const totalNum = Number(source.total);
  const total = Number.isFinite(totalNum) && totalNum >= 0 ? Math.floor(totalNum) : items.length;
  const pageNum = Number(source.page);
  const page = Number.isFinite(pageNum) && pageNum >= 1 ? Math.floor(pageNum) : 1;
  const totalPagesNum = Number(source.totalPages);
  const totalPages =
    Number.isFinite(totalPagesNum) && totalPagesNum >= 1
      ? Math.floor(totalPagesNum)
      : Math.max(1, Math.ceil(total / Math.max(1, limit)));
  const verifiedNum = Number(source.verifiedTotal);
  const verifiedTotal =
    Number.isFinite(verifiedNum) && verifiedNum >= 0 ? Math.floor(verifiedNum) : 0;

  return {
    items,
    total,
    page,
    limit,
    totalPages,
    verifiedTotal,
  };
}


export function isSafeExternalUrl(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeTelHref(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  return /^tel:\+?[0-9\-\s()]{7,24}$/.test(raw.trim());
}

export function isSafeImageSrc(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  return isSafeExternalUrl(trimmed);
}

export function resolvePublicAssetUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  const rawBase =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  const basePrefix = rawBase.endsWith('/') ? rawBase.slice(0, -1) : rawBase;
  if (!basePrefix || basePrefix === '/') {
    return trimmed;
  }
  if (trimmed.startsWith(`${basePrefix}/`)) {
    return trimmed;
  }
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) {
    return `${basePrefix}${trimmed}`;
  }
  return trimmed;
}

export function normalizeHotelGallery(
  galleryInput: unknown,
  photosFallback: unknown
): { hotelGallery: HotelPhotoItem[]; hotelPhotos: string[] } {
  const items: HotelPhotoItem[] = [];
  const seen = new Set<string>();

  if (Array.isArray(galleryInput)) {
    for (const rawItem of galleryInput) {
      if (typeof rawItem === 'string') {
        const url = rawItem.trim();
        if (isSafeImageSrc(url) && !seen.has(url)) {
          seen.add(url);
          items.push({ url, description: '', isMain: false });
        }
      } else if (rawItem && typeof rawItem === 'object') {
        const obj = rawItem as Record<string, unknown>;
        const url = typeof obj.url === 'string' ? obj.url.trim() : '';
        const description = typeof obj.description === 'string' ? obj.description.trim().slice(0, 220) : '';
        const isMain = Boolean(obj.isMain);
        if (isSafeImageSrc(url) && !seen.has(url)) {
          seen.add(url);
          items.push({ url, description, isMain });
        }
      }
    }
  }

  if (Array.isArray(photosFallback)) {
    for (const rawUrl of photosFallback) {
      const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
      if (isSafeImageSrc(url) && !seen.has(url)) {
        seen.add(url);
        items.push({ url, description: '', isMain: false });
      }
    }
  }

  if (items.length > 0) {
    const mainIdx = items.findIndex((item) => item.isMain);
    if (mainIdx > 0) {
      const [mainItem] = items.splice(mainIdx, 1);
      items.unshift(mainItem);
    }
    for (let i = 0; i < items.length; i++) {
      items[i].isMain = i === 0;
    }
  }

  return {
    hotelGallery: items,
    hotelPhotos: items.map((item) => item.url),
  };
}

export function slugifyTour(id: string, destination: string, hotelName: string): string {
  const clean = `${id}-${destination}-${hotelName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return clean || id.toLowerCase();
}

export function formatCurrencyAmount(amount: number, currency: Tour['currency']): string {
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(amount);
  if (currency === 'USD') return `$${formatted}`;
  if (currency === 'EUR') return `€${formatted}`;
  return `${formatted} UZS`;
}

export function formatPriceLabel(tour: Tour, lang: Language): string {
  const isVerified = tour.verificationStatus === 'verified' && tour.priceStatus === 'verified';
  if (!isVerified || tour.price === null || tour.price === undefined) {
    if (lang === 'ru') return 'Цена по запросу';
    if (lang === 'en') return 'Price on request';
    return "Narx so'rov asosida";
  }

  return formatCurrencyAmount(tour.price, tour.currency);
}

export function formatSecondaryPriceLabel(tour: Tour): string | null {
  const isVerified = tour.verificationStatus === 'verified' && tour.priceStatus === 'verified';
  if (!isVerified) return null;
  if (tour.currency !== 'UZS' && tour.priceUzs !== null && tour.priceUzs !== undefined) {
    return formatCurrencyAmount(tour.priceUzs, 'UZS');
  }
  if (tour.currency !== 'USD' && tour.priceUsd !== null && tour.priceUsd !== undefined) {
    return formatCurrencyAmount(tour.priceUsd, 'USD');
  }
  return null;
}

export interface ValidationResult<T> {
  ok: boolean;
  errors: Record<string, string>;
  data?: T;
}

export interface BookingInput {
  tourId?: unknown;
  customerName?: unknown;
  phoneNumber?: unknown;
  customerEmail?: unknown;
  adultsCount?: unknown;
  childrenCount?: unknown;
  travelersCount?: unknown;
  departureDate?: unknown;
  message?: unknown;
  countrySnapshot?: unknown;
  hotelSnapshot?: unknown;
}

const EmailSchema = z.string().email();

export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map((n) => Number(n));
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isValidBookingDepartureDate(dateStr: string, now = Date.now()): boolean {
  if (!isValidCalendarDate(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map((n) => Number(n));
  const targetMs = Date.UTC(y, m - 1, d);
  // Allow yesterday UTC (timezone safety across UTC-12..UTC+14) through 3 years ahead
  const yesterdayUtc = now - 24 * 60 * 60 * 1000;
  const maxFutureUtc = now + 3 * 366 * 24 * 60 * 60 * 1000;
  return targetMs >= yesterdayUtc && targetMs <= maxFutureUtc;
}

export function validateBookingInput(input: BookingInput): ValidationResult<{
  tourId: string;
  customerName: string;
  phoneNumber: string;
  customerEmail: string;
  adultsCount: number;
  childrenCount: number;
  travelersCount: number;
  departureDate: string;
  message: string;
  countrySnapshot: string;
  hotelSnapshot: string;
}> {
  const errors: Record<string, string> = {};

  const tourId = typeof input.tourId === 'string' ? input.tourId.trim() : '';
  const customerName = typeof input.customerName === 'string' ? input.customerName.trim() : '';
  const phoneNumber = typeof input.phoneNumber === 'string' ? input.phoneNumber.trim() : '';
  const customerEmail = typeof input.customerEmail === 'string' ? input.customerEmail.trim() : '';
  const departureDate = typeof input.departureDate === 'string' ? input.departureDate.trim() : '';
  const message = typeof input.message === 'string' ? input.message.trim().slice(0, 1200) : '';
  const countrySnapshot =
    typeof input.countrySnapshot === 'string' ? input.countrySnapshot.trim().slice(0, 120) : '';
  const hotelSnapshot =
    typeof input.hotelSnapshot === 'string' ? input.hotelSnapshot.trim().slice(0, 160) : '';

  const hasAdultsField = input.adultsCount !== undefined && input.adultsCount !== null && input.adultsCount !== '';
  const hasChildrenField = input.childrenCount !== undefined && input.childrenCount !== null && input.childrenCount !== '';

  const adultsCount = hasAdultsField ? Number(input.adultsCount) : Number(input.travelersCount ?? 2);
  const childrenCount = hasChildrenField ? Number(input.childrenCount) : 0;

  if (!Number.isInteger(adultsCount) || adultsCount < 1 || adultsCount > 20) {
    errors.adultsCount = 'Adults count must be between 1 and 20';
    errors.travelersCount = errors.adultsCount;
  }
  if (!Number.isInteger(childrenCount) || childrenCount < 0 || childrenCount > 15) {
    errors.childrenCount = 'Children count must be between 0 and 15';
  }

  const travelersCount =
    Number.isInteger(adultsCount) && Number.isInteger(childrenCount)
      ? Math.min(35, adultsCount + childrenCount)
      : 0;

  if (!tourId) {
    errors.tourId = 'Tour selection is required';
  }
  if (customerName.length < 2 || customerName.length > 100) {
    errors.customerName = 'Customer name must be between 2 and 100 characters';
  }
  const phoneDigits = phoneNumber.replace(/\D/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 16) {
    errors.phoneNumber = 'Valid phone number is required (e.g., +998 88 999 00 15)';
  }
  if (customerEmail && !EmailSchema.safeParse(customerEmail).success) {
    errors.customerEmail = 'Please enter a valid email address';
  }
  if (!isValidBookingDepartureDate(departureDate)) {
    errors.departureDate = 'Valid future departure date is required (YYYY-MM-DD)';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      tourId,
      customerName,
      phoneNumber,
      customerEmail,
      adultsCount,
      childrenCount,
      travelersCount,
      departureDate,
      message,
      countrySnapshot,
      hotelSnapshot,
    },
  };
}

export interface ReviewInput {
  bookingCode?: unknown;
  tourId?: unknown;
  authorName?: unknown;
  rating?: unknown;
  comment?: unknown;
  photoUrl?: unknown;
  destinationNote?: unknown;
  isApproved?: unknown;
}

export function validateReviewInput(
  input: ReviewInput,
  options: { isAdmin?: boolean } = {}
): ValidationResult<{
  bookingCode: string;
  tourId: string;
  authorName: string;
  rating: number;
  comment: string;
  photoUrl: string | null;
  destinationNote: string | null;
  isApproved: boolean;
}> {
  const errors: Record<string, string> = {};
  const bookingCode =
    typeof input.bookingCode === 'string' ? input.bookingCode.trim().toUpperCase() : '';
  const tourId = typeof input.tourId === 'string' && input.tourId.trim() ? input.tourId.trim() : 'IMP-001';
  const authorName = typeof input.authorName === 'string' ? input.authorName.trim() : '';
  const comment = typeof input.comment === 'string' ? input.comment.trim() : '';
  const rating = typeof input.rating === 'number' ? input.rating : Number(input.rating);
  const rawPhoto = typeof input.photoUrl === 'string' ? input.photoUrl.trim() : '';
  const photoUrl = rawPhoto && isSafeImageSrc(rawPhoto) ? rawPhoto : null;
  const destinationNote =
    typeof input.destinationNote === 'string' && input.destinationNote.trim()
      ? input.destinationNote.trim().slice(0, 120)
      : null;
  const isApproved = options.isAdmin ? Boolean(input.isApproved) : false;

  if (!options.isAdmin) {
    if (!/^BK-[A-Z0-9]{4,16}$/.test(bookingCode)) {
      errors.bookingCode = 'Valid booking code required (e.g., BK-1042AB)';
    }
    if (!input.tourId || typeof input.tourId !== 'string' || !input.tourId.trim()) {
      errors.tourId = 'Tour ID is required';
    }
  } else if (bookingCode && !/^BK-[A-Z0-9]{4,16}$/.test(bookingCode)) {
    errors.bookingCode = 'Booking code must match BK-XXXXXX or leave blank';
  }

  if (rawPhoto && !photoUrl) {
    errors.photoUrl = 'Invalid photo URL';
  }
  if (authorName.length < 2 || authorName.length > 80) {
    errors.authorName = 'Author name must be 2–80 characters';
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Rating must be between 1 and 5';
  }
  if (comment.length < 10 || comment.length > 1000) {
    errors.comment = 'Review text must be 10–1000 characters';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    errors: {},
    data: {
      bookingCode: bookingCode || 'VERIFIED-CLIENT',
      tourId,
      authorName,
      rating,
      comment,
      photoUrl,
      destinationNote,
      isApproved,
    },
  };
}

function parseOptionalPositiveNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : NaN;
}

function parseOptionalDate(raw: unknown): string | null {
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

export function validateTourInput(input: Partial<Tour>): ValidationResult<Omit<Tour, 'slug' | 'updatedAt'>> {
  const errors: Record<string, string> = {};

  const id = typeof input.id === 'string' ? input.id.trim().toUpperCase() : '';
  const country = typeof input.country === 'string' ? input.country.trim() : '';
  const destination = typeof input.destination === 'string' ? input.destination.trim() : '';
  const hotelName = typeof input.hotelName === 'string' ? input.hotelName.trim() : '';
  const title =
    typeof input.title === 'string' && input.title.trim()
      ? input.title.trim().slice(0, 180)
      : `${hotelName} — ${destination}`;
  const hotelStars = Number(input.hotelStars ?? 5);
  const hotelLocation = typeof input.hotelLocation === 'string' ? input.hotelLocation.trim() : '';
  const latitude = Number(input.latitude ?? 0);
  const longitude = Number(input.longitude ?? 0);
  const officialWebsite = typeof input.officialWebsite === 'string' ? input.officialWebsite.trim() : '';
  const durationNights = Number(input.durationNights ?? 7);
  const departureCity = typeof input.departureCity === 'string' ? input.departureCity.trim() : 'Toshkent (TAS)';
  const departureDate = parseOptionalDate(input.departureDate);
  const returnDate = parseOptionalDate(input.returnDate);
  const priceValidUntil = parseOptionalDate(input.priceValidUntil);
  const lastVerifiedAt = parseOptionalDate(input.lastVerifiedAt);

  const verificationStatus = input.verificationStatus === 'verified' ? 'verified' : 'unverified';
  const publicationStatus: PublicationStatus =
    input.publicationStatus === 'draft' ? 'draft' : 'published';
  const rawPrice = parseOptionalPositiveNumber(input.price);
  const rawPriceUsd = parseOptionalPositiveNumber(input.priceUsd);
  const rawPriceUzs = parseOptionalPositiveNumber(input.priceUzs);
  const rawPricePerPerson = parseOptionalPositiveNumber(input.pricePerPerson);
  const rawPriceForTwo = parseOptionalPositiveNumber(input.priceForTwo);
  const rawAvailablePlaces = parseOptionalPositiveNumber(input.availablePlaces);

  const currency = typeof input.currency === 'string' && VALID_CURRENCIES.has(input.currency)
    ? (input.currency as 'USD' | 'EUR' | 'UZS')
    : 'USD';

  const mealPlan = typeof input.mealPlan === 'string' && VALID_MEAL_PLANS.has(input.mealPlan)
    ? (input.mealPlan as MealPlan)
    : 'BB';

  if (!id || !/^[A-Z0-9-]{3,24}$/.test(id)) {
    errors.id = 'Tour ID must be 3–24 alphanumeric/hyphen characters';
  }
  if (!country) errors.country = 'Country is required';
  if (!destination) errors.destination = 'Destination is required';
  if (!hotelName) errors.hotelName = 'Hotel name is required';
  if (!Number.isInteger(hotelStars) || hotelStars < 1 || hotelStars > 5) {
    errors.hotelStars = 'Hotel stars must be between 1 and 5';
  }
  if (!Number.isInteger(durationNights) || durationNights < 1 || durationNights > 60) {
    errors.durationNights = 'Duration nights must be between 1 and 60';
  }
  if (officialWebsite && !isSafeExternalUrl(officialWebsite)) {
    errors.officialWebsite = 'Official website must be an http/https URL';
  }
  if (rawPrice !== null && (Number.isNaN(rawPrice) || rawPrice < 0)) {
    errors.price = 'Price must be a non-negative number';
  }
  if (rawPriceUsd !== null && (Number.isNaN(rawPriceUsd) || rawPriceUsd < 0)) {
    errors.priceUsd = 'USD price must be a non-negative number';
  }
  if (rawPriceUzs !== null && (Number.isNaN(rawPriceUzs) || rawPriceUzs < 0)) {
    errors.priceUzs = 'UZS price must be a non-negative number';
  }
  if (rawPricePerPerson !== null && (Number.isNaN(rawPricePerPerson) || rawPricePerPerson < 0)) {
    errors.pricePerPerson = 'Price per person must be a non-negative number';
  }
  if (rawPriceForTwo !== null && (Number.isNaN(rawPriceForTwo) || rawPriceForTwo < 0)) {
    errors.priceForTwo = 'Price for two must be a non-negative number';
  }
  if (
    rawAvailablePlaces !== null &&
    (!Number.isInteger(rawAvailablePlaces) || rawAvailablePlaces < 0 || rawAvailablePlaces > 500)
  ) {
    errors.availablePlaces = 'Available places must be a whole number (0–500)';
  }
  if (departureDate && returnDate && returnDate < departureDate) {
    errors.returnDate = 'Return date must be on or after departure date';
  }

  const { hotelGallery, hotelPhotos } = normalizeHotelGallery(
    input.hotelGallery,
    input.hotelPhotos
  );

  const tourPhotos = Array.isArray(input.tourPhotos)
    ? input.tourPhotos.map((u) => String(u).trim()).filter((u) => isSafeImageSrc(u))
    : [];

  const availableDates = Array.isArray(input.availableDates)
    ? input.availableDates.map((d) => String(d).trim()).filter(Boolean)
    : [];

  const facilities = Array.isArray(input.facilities)
    ? input.facilities.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const includedServices = Array.isArray(input.includedServices)
    ? input.includedServices.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const excludedServices = Array.isArray(input.excludedServices)
    ? input.excludedServices.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const hasVerifiedPrice =
    verificationStatus === 'verified' && rawPrice !== null && !Number.isNaN(rawPrice);

  const finalPrice = hasVerifiedPrice ? rawPrice : null;
  const finalPriceUsd =
    verificationStatus === 'verified'
      ? rawPriceUsd ?? (currency === 'USD' ? finalPrice : null)
      : null;
  const finalPriceUzs =
    verificationStatus === 'verified'
      ? rawPriceUzs ?? (currency === 'UZS' ? finalPrice : null)
      : null;
  const finalPricePerPerson =
    verificationStatus === 'verified' && rawPricePerPerson !== null && !Number.isNaN(rawPricePerPerson)
      ? rawPricePerPerson
      : null;
  const finalPriceForTwo =
    verificationStatus === 'verified' && rawPriceForTwo !== null && !Number.isNaN(rawPriceForTwo)
      ? rawPriceForTwo
      : null;
  const finalPriceStatus = hasVerifiedPrice ? 'verified' : 'on_request';

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      id,
      title,
      country,
      destination,
      hotelName,
      hotelStars,
      hotelPhotos,
      hotelGallery,
      tourPhotos,
      hotelLocation: hotelLocation || `${destination}, ${country}`,
      latitude: Number.isFinite(latitude) ? latitude : 0,
      longitude: Number.isFinite(longitude) ? longitude : 0,
      officialWebsite,
      durationNights,
      departureCity: departureCity || 'Toshkent (TAS)',
      departureDate,
      returnDate,
      availableDates,
      availablePlaces: rawAvailablePlaces,
      price: finalPrice,
      priceUsd: finalPriceUsd,
      priceUzs: finalPriceUzs,
      pricePerPerson: finalPricePerPerson,
      priceForTwo: finalPriceForTwo,
      priceValidUntil,
      lastVerifiedAt:
        lastVerifiedAt || (verificationStatus === 'verified' ? new Date().toISOString().split('T')[0] : null),
      supplierInfo:
        typeof input.supplierInfo === 'string' && input.supplierInfo.trim()
          ? input.supplierInfo.trim().slice(0, 200)
          : null,
      currency,
      priceStatus: finalPriceStatus,
      mealPlan,
      flightInfo:
        typeof input.flightInfo === 'string' && input.flightInfo.trim()
          ? input.flightInfo.trim()
          : null,
      transferInfo:
        typeof input.transferInfo === 'string' && input.transferInfo.trim()
          ? input.transferInfo.trim()
          : null,
      insuranceInfo:
        typeof input.insuranceInfo === 'string' && input.insuranceInfo.trim()
          ? input.insuranceInfo.trim().slice(0, 240)
          : null,
      facilities,
      includedServices,
      excludedServices,
      descriptionUz: typeof input.descriptionUz === 'string' ? input.descriptionUz.trim() : '',
      descriptionRu: typeof input.descriptionRu === 'string' ? input.descriptionRu.trim() : '',
      descriptionEn: typeof input.descriptionEn === 'string' ? input.descriptionEn.trim() : '',
      verificationStatus,
      publicationStatus,
      isDemo: verificationStatus !== 'verified',
      isAvailable: input.isAvailable !== false,
      isFeatured: Boolean(input.isFeatured),
      isSpecialOffer: Boolean(input.isSpecialOffer),
      specialOfferNote:
        typeof input.specialOfferNote === 'string' && input.specialOfferNote.trim()
          ? input.specialOfferNote.trim()
          : null,
      sourceNote:
        typeof input.sourceNote === 'string' && input.sourceNote.trim()
          ? input.sourceNote.trim()
          : 'Unverified catalog record — hotel rates, flights, and imagery require admin verification from an official supplier.',
    },
  };
}

const HotelSchema = z.object({
  id: z.string().trim().min(2).max(40).optional(),
  name: z.string().trim().min(2).max(160),
  country: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  stars: z.coerce.number().int().min(1).max(5).default(5),
  location: z.string().trim().max(200).optional(),
  descriptionUz: z.string().trim().max(1500).optional(),
  descriptionRu: z.string().trim().max(1500).optional(),
  descriptionEn: z.string().trim().max(1500).optional(),
  photos: z.array(z.string()).optional(),
  facilities: z.array(z.string()).optional(),
  officialWebsite: z.string().trim().optional(),
  isDemo: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

export function validateHotelInput(input: Partial<Hotel>): ValidationResult<Omit<Hotel, 'updatedAt'>> {
  const parsed = HotelSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      errors[String(issue.path[0] || 'name')] = issue.message;
    }
    return { ok: false, errors };
  }
  const d = parsed.data;
  if (d.officialWebsite && !isSafeExternalUrl(d.officialWebsite)) {
    return { ok: false, errors: { officialWebsite: 'Official website must start with http:// or https://' } };
  }
  const safePhotos = (d.photos || []).map((p) => p.trim()).filter((p) => isSafeImageSrc(p));
  const id =
    d.id?.toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
    `htl-${d.city.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    ok: true,
    errors: {},
    data: {
      id,
      name: d.name,
      country: d.country,
      city: d.city,
      stars: d.stars,
      location: d.location || `${d.city}, ${d.country}`,
      descriptionUz: d.descriptionUz || '',
      descriptionRu: d.descriptionRu || '',
      descriptionEn: d.descriptionEn || '',
      photos: safePhotos,
      facilities: (d.facilities || []).map((f) => f.trim()).filter(Boolean),
      officialWebsite: d.officialWebsite || '',
      isDemo: d.isDemo ?? false,
      isPublished: d.isPublished ?? true,
    },
  };
}

const OfferSchema = z.object({
  id: z.string().trim().min(2).max(40).optional(),
  titleUz: z.string().trim().min(2).max(160),
  titleRu: z.string().trim().max(160).optional(),
  titleEn: z.string().trim().max(160).optional(),
  badge: z.string().trim().max(60).optional(),
  country: z.string().trim().max(80).optional(),
  destination: z.string().trim().max(80).optional(),
  discountText: z.string().trim().max(80).optional(),
  validUntil: z.string().trim().nullable().optional(),
  descriptionUz: z.string().trim().max(1000).optional(),
  descriptionRu: z.string().trim().max(1000).optional(),
  descriptionEn: z.string().trim().max(1000).optional(),
  imageUrl: z.string().trim().nullable().optional(),
  tourId: z.string().trim().nullable().optional(),
  isPublished: z.boolean().optional(),
  isDemo: z.boolean().optional(),
});

export function validateOfferInput(input: Partial<Offer>): ValidationResult<Omit<Offer, 'updatedAt'>> {
  const parsed = OfferSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      errors[String(issue.path[0] || 'titleUz')] = issue.message;
    }
    return { ok: false, errors };
  }
  const d = parsed.data;
  const imageUrl = d.imageUrl && isSafeImageSrc(d.imageUrl) ? d.imageUrl : null;
  const id =
    d.id?.toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
    `off-${Math.random().toString(36).slice(2, 8)}`;

  return {
    ok: true,
    errors: {},
    data: {
      id,
      titleUz: d.titleUz,
      titleRu: d.titleRu || d.titleUz,
      titleEn: d.titleEn || d.titleUz,
      badge: d.badge || 'DEMO',
      country: d.country || '',
      destination: d.destination || '',
      discountText: d.discountText || '',
      validUntil: d.validUntil || null,
      descriptionUz: d.descriptionUz || '',
      descriptionRu: d.descriptionRu || '',
      descriptionEn: d.descriptionEn || '',
      imageUrl,
      tourId: d.tourId || null,
      isPublished: d.isPublished ?? true,
      isDemo: d.isDemo ?? false,
    },
  };
}

export function validateSiteSettingsInput(input: Partial<SiteSettings>): ValidationResult<SiteSettings> {
  const str = (val: unknown, fallback: string, maxLen = 1000): string => {
    if (typeof val !== 'string') return fallback;
    const trimmed = val.trim();
    return trimmed ? trimmed.slice(0, maxLen) : fallback;
  };
  const optionalStr = (val: unknown, maxLen = 300): string => {
    return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
  };

  const telegramUrl = str(input.telegramUrl, DEFAULT_SITE_SETTINGS.telegramUrl, 300);
  if (!isSafeExternalUrl(telegramUrl)) {
    return { ok: false, errors: { telegramUrl: 'Telegram URL must start with https:// or http://' } };
  }

  const instagramUrl = optionalStr(input.instagramUrl, 300);
  if (instagramUrl && !isSafeExternalUrl(instagramUrl)) {
    return { ok: false, errors: { instagramUrl: 'Instagram URL must start with https:// or http://' } };
  }
  const facebookUrl = optionalStr(input.facebookUrl, 300);
  if (facebookUrl && !isSafeExternalUrl(facebookUrl)) {
    return { ok: false, errors: { facebookUrl: 'Facebook URL must start with https:// or http://' } };
  }
  const youtubeUrl = optionalStr(input.youtubeUrl, 300);
  if (youtubeUrl && !isSafeExternalUrl(youtubeUrl)) {
    return { ok: false, errors: { youtubeUrl: 'YouTube URL must start with https:// or http://' } };
  }

  const phoneDisplay = str(input.phoneDisplay, DEFAULT_SITE_SETTINGS.phoneDisplay, 60);
  const rawPhoneHref =
    typeof input.phoneHref === 'string' && input.phoneHref.trim()
      ? input.phoneHref.trim()
      : `tel:${phoneDisplay.replace(/[^\d+]/g, '')}`;
  if (!isSafeTelHref(rawPhoneHref)) {
    return { ok: false, errors: { phoneHref: 'Phone link must be a valid tel:+... number' } };
  }

  const heroImageUrl =
    typeof input.heroImageUrl === 'string' && isSafeImageSrc(input.heroImageUrl)
      ? input.heroImageUrl.trim()
      : DEFAULT_SITE_SETTINGS.heroImageUrl;

  const aboutImageUrl =
    typeof input.aboutImageUrl === 'string' && isSafeImageSrc(input.aboutImageUrl)
      ? input.aboutImageUrl.trim()
      : DEFAULT_SITE_SETTINGS.aboutImageUrl;

  const logoUrl =
    typeof input.logoUrl === 'string' && isSafeImageSrc(input.logoUrl)
      ? input.logoUrl.trim()
      : '';

  const enabledLanguages = Array.isArray(input.enabledLanguages)
    ? (input.enabledLanguages.filter((l) => l === 'uz' || l === 'ru' || l === 'en') as Language[])
    : (['uz', 'ru', 'en'] as Language[]);

  return {
    ok: true,
    errors: {},
    data: {
      siteName: str(input.siteName, DEFAULT_SITE_SETTINGS.siteName || 'IMPERIYA TRAVEL.UZ', 100),
      logoUrl,
      heroEyebrowUz: str(input.heroEyebrowUz, DEFAULT_SITE_SETTINGS.heroEyebrowUz, 160),
      heroEyebrowRu: str(input.heroEyebrowRu, DEFAULT_SITE_SETTINGS.heroEyebrowRu, 160),
      heroEyebrowEn: str(input.heroEyebrowEn, DEFAULT_SITE_SETTINGS.heroEyebrowEn, 160),
      heroTitleUz: str(input.heroTitleUz, DEFAULT_SITE_SETTINGS.heroTitleUz, 220),
      heroTitleRu: str(input.heroTitleRu, DEFAULT_SITE_SETTINGS.heroTitleRu, 220),
      heroTitleEn: str(input.heroTitleEn, DEFAULT_SITE_SETTINGS.heroTitleEn, 220),
      heroSubtitleUz: str(input.heroSubtitleUz, DEFAULT_SITE_SETTINGS.heroSubtitleUz, 500),
      heroSubtitleRu: str(input.heroSubtitleRu, DEFAULT_SITE_SETTINGS.heroSubtitleRu, 500),
      heroSubtitleEn: str(input.heroSubtitleEn, DEFAULT_SITE_SETTINGS.heroSubtitleEn, 500),
      heroImageUrl,
      specialBannerUz: str(input.specialBannerUz, DEFAULT_SITE_SETTINGS.specialBannerUz, 500),
      specialBannerRu: str(input.specialBannerRu, DEFAULT_SITE_SETTINGS.specialBannerRu, 500),
      specialBannerEn: str(input.specialBannerEn, DEFAULT_SITE_SETTINGS.specialBannerEn, 500),
      aboutTitleUz: str(input.aboutTitleUz, DEFAULT_SITE_SETTINGS.aboutTitleUz, 200),
      aboutTitleRu: str(input.aboutTitleRu, DEFAULT_SITE_SETTINGS.aboutTitleRu, 200),
      aboutTitleEn: str(input.aboutTitleEn, DEFAULT_SITE_SETTINGS.aboutTitleEn, 200),
      aboutBodyUz: str(input.aboutBodyUz, DEFAULT_SITE_SETTINGS.aboutBodyUz, 1200),
      aboutBodyRu: str(input.aboutBodyRu, DEFAULT_SITE_SETTINGS.aboutBodyRu, 1200),
      aboutBodyEn: str(input.aboutBodyEn, DEFAULT_SITE_SETTINGS.aboutBodyEn, 1200),
      aboutMissionUz: str(input.aboutMissionUz, DEFAULT_SITE_SETTINGS.aboutMissionUz, 800),
      aboutMissionRu: str(input.aboutMissionRu, DEFAULT_SITE_SETTINGS.aboutMissionRu, 800),
      aboutMissionEn: str(input.aboutMissionEn, DEFAULT_SITE_SETTINGS.aboutMissionEn, 800),
      aboutApproachUz: str(input.aboutApproachUz, DEFAULT_SITE_SETTINGS.aboutApproachUz, 800),
      aboutApproachRu: str(input.aboutApproachRu, DEFAULT_SITE_SETTINGS.aboutApproachRu, 800),
      aboutApproachEn: str(input.aboutApproachEn, DEFAULT_SITE_SETTINGS.aboutApproachEn, 800),
      aboutImageUrl,
      telegramUrl,
      phoneDisplay,
      phoneHref: rawPhoneHref,
      whatsappNumber: optionalStr(input.whatsappNumber, 40),
      instagramUrl,
      facebookUrl,
      youtubeUrl,
      enabledLanguages: enabledLanguages.length > 0 ? enabledLanguages : ['uz', 'ru', 'en'],
      seoTitleUz: str(input.seoTitleUz, DEFAULT_SITE_SETTINGS.seoTitleUz || '', 200),
      seoTitleRu: str(input.seoTitleRu, DEFAULT_SITE_SETTINGS.seoTitleRu || '', 200),
      seoTitleEn: str(input.seoTitleEn, DEFAULT_SITE_SETTINGS.seoTitleEn || '', 200),
      seoDescriptionUz: str(input.seoDescriptionUz, DEFAULT_SITE_SETTINGS.seoDescriptionUz || '', 400),
      seoDescriptionRu: str(input.seoDescriptionRu, DEFAULT_SITE_SETTINGS.seoDescriptionRu || '', 400),
      seoDescriptionEn: str(input.seoDescriptionEn, DEFAULT_SITE_SETTINGS.seoDescriptionEn || '', 400),
      googleAnalyticsId: optionalStr(input.googleAnalyticsId, 60),
      gscVerification: optionalStr(input.gscVerification, 120),
      officeAddressUz: str(input.officeAddressUz, DEFAULT_SITE_SETTINGS.officeAddressUz, 300),
      officeAddressRu: str(input.officeAddressRu, DEFAULT_SITE_SETTINGS.officeAddressRu, 300),
      officeAddressEn: str(input.officeAddressEn, DEFAULT_SITE_SETTINGS.officeAddressEn, 300),
      workingHoursUz: str(input.workingHoursUz, DEFAULT_SITE_SETTINGS.workingHoursUz, 200),
      workingHoursRu: str(input.workingHoursRu, DEFAULT_SITE_SETTINGS.workingHoursRu, 200),
      workingHoursEn: str(input.workingHoursEn, DEFAULT_SITE_SETTINGS.workingHoursEn, 200),
      updatedAt: new Date().toISOString(),
    },
  };
}

export function filterToursList(
  tours: Tour[],
  filters: {
    country?: string;
    destination?: string;
    stars?: number;
    mealPlan?: string;
    maxPrice?: number;
    q?: string;
  }
): Tour[] {
  return tours.filter((t) => {
    if (!t.isAvailable) return false;
    if (filters.country && t.country.toLowerCase() !== filters.country.trim().toLowerCase()) {
      return false;
    }
    if (
      filters.destination &&
      t.destination.toLowerCase() !== filters.destination.trim().toLowerCase()
    ) {
      return false;
    }
    if (filters.stars && t.hotelStars !== filters.stars) {
      return false;
    }
    if (filters.mealPlan && t.mealPlan !== filters.mealPlan) {
      return false;
    }
    if (
      filters.maxPrice !== undefined &&
      (t.verificationStatus !== 'verified' || t.price === null || t.price > filters.maxPrice)
    ) {
      return false;
    }
    if (filters.q) {
      const needle = filters.q.trim().toLowerCase();
      const hay = `${t.id} ${t.title || ''} ${t.country} ${t.destination} ${t.hotelName} ${t.hotelLocation}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

const NewsInputSchema = z.object({
  id: z.string().trim().max(80).optional(),
  slug: z.string().trim().max(120).optional(),
  titleUz: z.string().trim().min(3, 'News title (UZ) is required').max(200),
  titleRu: z.string().trim().max(200).optional(),
  titleEn: z.string().trim().max(200).optional(),
  summaryUz: z.string().trim().max(500).optional(),
  summaryRu: z.string().trim().max(500).optional(),
  summaryEn: z.string().trim().max(500).optional(),
  bodyUz: z.string().trim().max(6000).optional(),
  bodyRu: z.string().trim().max(6000).optional(),
  bodyEn: z.string().trim().max(6000).optional(),
  category: z.enum(['news', 'announcement']).optional(),
  imageUrl: z.string().trim().max(600).nullable().optional(),
  isPublished: z.boolean().optional(),
  isDemo: z.boolean().optional(),
  publishedAt: z.string().trim().max(40).optional(),
});

export function validateNewsInput(
  input: Record<string, unknown>
): ValidationResult<Omit<NewsItem, 'updatedAt'>> {
  const parsed = NewsInputSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      errors[String(issue.path[0] || 'news')] = issue.message;
    }
    return { ok: false, errors };
  }

  const d = parsed.data;
  const rawSlug = (d.slug || d.id || d.titleEn || d.titleUz)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const slug = rawSlug || `news-${Date.now()}`;
  const id = (d.id || slug).toLowerCase().replace(/[^a-z0-9-_]+/g, '-').slice(0, 80);
  const imageUrl = d.imageUrl && isSafeImageSrc(d.imageUrl) ? d.imageUrl : null;
  if (d.imageUrl && !imageUrl) {
    return { ok: false, errors: { imageUrl: 'Invalid image URL' } };
  }

  return {
    ok: true,
    errors: {},
    data: {
      id,
      slug,
      titleUz: d.titleUz,
      titleRu: d.titleRu || d.titleUz,
      titleEn: d.titleEn || d.titleUz,
      summaryUz: d.summaryUz || '',
      summaryRu: d.summaryRu || d.summaryUz || '',
      summaryEn: d.summaryEn || d.summaryUz || '',
      bodyUz: d.bodyUz || d.summaryUz || '',
      bodyRu: d.bodyRu || d.bodyUz || d.summaryRu || '',
      bodyEn: d.bodyEn || d.bodyUz || d.summaryEn || '',
      category: (d.category || 'news') as NewsCategory,
      imageUrl,
      isPublished: d.isPublished ?? true,
      isDemo: d.isDemo ?? false,
      publishedAt: d.publishedAt && d.publishedAt.length >= 4 ? d.publishedAt : new Date().toISOString(),
    },
  };
}

export function validateDestinationInput(
  input: Record<string, unknown>
): ValidationResult<Destination> {
  const rawId = typeof input.id === 'string' ? input.id.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') : '';
  const country = typeof input.country === 'string' ? input.country.trim().slice(0, 120) : '';
  const city = typeof input.city === 'string' ? input.city.trim().slice(0, 120) : '';
  if (!rawId || !country || !city) {
    return { ok: false, errors: { destination: 'Destination id, country, and city are required' } };
  }

  const rawCover = typeof input.coverImageUrl === 'string' ? input.coverImageUrl.trim() : '';
  if (rawCover && !isSafeImageSrc(rawCover)) {
    return { ok: false, errors: { coverImageUrl: 'Invalid cover image URL' } };
  }

  const lat = Number(input.latitude ?? 0);
  const lng = Number(input.longitude ?? 0);

  return {
    ok: true,
    errors: {},
    data: {
      id: rawId,
      country,
      city,
      region: typeof input.region === 'string' && input.region.trim() ? input.region.trim().slice(0, 80) : 'Global',
      descriptionUz: typeof input.descriptionUz === 'string' ? input.descriptionUz.trim().slice(0, 1200) : '',
      descriptionRu: typeof input.descriptionRu === 'string' ? input.descriptionRu.trim().slice(0, 1200) : '',
      descriptionEn: typeof input.descriptionEn === 'string' ? input.descriptionEn.trim().slice(0, 1200) : '',
      latitude: Number.isFinite(lat) ? lat : 0,
      longitude: Number.isFinite(lng) ? lng : 0,
      coverImageUrl: rawCover || null,
      category:
        typeof input.category === 'string' && input.category.trim()
          ? input.category.trim().slice(0, 80)
          : 'Luxury Travel',
      isPopular: Boolean(input.isPopular),
    },
  };
}

export function localizeBookingFieldErrors(
  errors: Record<string, string>,
  lang: Language
): Record<string, string> {
  if (!errors || typeof errors !== 'object') return {};
  const map: Record<Language, Record<string, string>> = {
    uz: {
      tourId: 'Iltimos, tur paketini tanlang.',
      customerName: 'Ism va familiyangizni kiriting (kamida 2 ta harf).',
      phoneNumber: "To'g'ri telefon raqamini kiriting (masalan: +998 88 999 00 15).",
      customerEmail: "Elektron pochta manzilini to'g'ri kiriting.",
      departureDate: "Jo'nash sanasini tanlang (bugundan oldin bo'lmasligi kerak).",
      adultsCount: 'Kattalar soni 1 dan 20 gacha bo‘lishi kerak.',
      childrenCount: 'Bolalar soni 0 dan 15 gacha bo‘lishi kerak.',
    },
    ru: {
      tourId: 'Пожалуйста, выберите турпакет.',
      customerName: 'Укажите имя и фамилию (минимум 2 символа).',
      phoneNumber: 'Введите корректный номер телефона (например: +998 88 999 00 15).',
      customerEmail: 'Введите корректный email адрес.',
      departureDate: 'Укажите корректную дату вылета.',
      adultsCount: 'Количество взрослых должно быть от 1 до 20.',
      childrenCount: 'Количество детей должно быть от 0 до 15.',
    },
    en: {
      tourId: 'Please select a tour package.',
      customerName: 'Please enter your full name (2–100 characters).',
      phoneNumber: 'Please enter a valid phone number (e.g., +998 88 999 00 15).',
      customerEmail: 'Please enter a valid email address.',
      departureDate: 'Please choose a valid departure date.',
      adultsCount: 'Adults count must be between 1 and 20.',
      childrenCount: 'Children count must be between 0 and 15.',
    },
  };
  const pack = map[lang] || map.uz;
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(errors)) {
    result[key] = pack[key] || val;
  }
  return result;
}

export interface BookingTelegramShareInput {
  bookingCode?: string;
  tourId: string;
  hotelName?: string;
  country?: string;
  destination?: string;
  departureDate: string;
  adultsCount: number;
  childrenCount: number;
  customerName: string;
  phoneNumber: string;
  customerEmail?: string | null;
  message?: string | null;
  lang?: Language;
}

export function buildBookingTelegramShare(
  telegramUrl: string,
  input: BookingTelegramShareInput
): { url: string; text: string } {
  const safeBase = isSafeExternalUrl(telegramUrl)
    ? telegramUrl
    : DEFAULT_SITE_SETTINGS.telegramUrl;

  const lang: Language = input.lang === 'ru' || input.lang === 'en' ? input.lang : 'uz';
  const clean = (v?: string | null) => String(v || '').replace(/\s+/g, ' ').trim();
  const locationParts = [clean(input.country), clean(input.destination)].filter(Boolean);
  const locationText = locationParts.join(' · ');
  const email = clean(input.customerEmail);
  const note = clean(input.message);
  const code = clean(input.bookingCode);
  const hotel = clean(input.hotelName);
  const tourId = clean(input.tourId);

  const lines =
    lang === 'ru'
      ? [
          'Здравствуйте! Заявка на бронирование с сайта IMPERIYA TRAVEL.UZ:',
          '',
          code ? `Код брони: ${code}` : '',
          tourId ? `ID тура: ${tourId}` : '',
          hotel ? `Отель: ${hotel}` : '',
          locationText ? `Страна / Направление: ${locationText}` : '',
          `Дата вылета: ${clean(input.departureDate)}`,
          `Туристы: ${Number(input.adultsCount) || 1} взр., ${Math.max(0, Number(input.childrenCount) || 0)} реб.`,
          `Имя: ${clean(input.customerName)}`,
          `Телефон: ${clean(input.phoneNumber)}`,
          email ? `Email: ${email}` : '',
          note ? `Комментарий: ${note}` : '',
        ]
      : lang === 'en'
        ? [
            'Hello! Booking request from IMPERIYA TRAVEL.UZ:',
            '',
            code ? `Booking code: ${code}` : '',
            tourId ? `Tour ID: ${tourId}` : '',
            hotel ? `Hotel: ${hotel}` : '',
            locationText ? `Country / Destination: ${locationText}` : '',
            `Departure date: ${clean(input.departureDate)}`,
            `Guests: ${Number(input.adultsCount) || 1} adults, ${Math.max(0, Number(input.childrenCount) || 0)} children`,
            `Full name: ${clean(input.customerName)}`,
            `Phone: ${clean(input.phoneNumber)}`,
            email ? `Email: ${email}` : '',
            note ? `Message: ${note}` : '',
          ]
        : [
            "Assalomu alaykum! IMPERIYA TRAVEL.UZ saytidan bron so'rovi:",
            '',
            code ? `Bron kodi: ${code}` : '',
            tourId ? `Tur ID: ${tourId}` : '',
            hotel ? `Mehmonxona: ${hotel}` : '',
            locationText ? `Mamlakat / Yo'nalish: ${locationText}` : '',
            `Jo'nash sanasi: ${clean(input.departureDate)}`,
            `Sayohatchilar: ${Number(input.adultsCount) || 1} katta, ${Math.max(0, Number(input.childrenCount) || 0)} bola`,
            `F.I.Sh.: ${clean(input.customerName)}`,
            `Telefon: ${clean(input.phoneNumber)}`,
            email ? `Email: ${email}` : '',
            note ? `Qo'shimcha xabar: ${note}` : '',
          ];

  const text = lines.filter((line, idx) => idx === 1 || Boolean(line)).join('\n');

  try {
    const parsed = new URL(safeBase);
    parsed.searchParams.set('text', text);
    return { url: parsed.toString(), text };
  } catch {
    const fallback = new URL(DEFAULT_SITE_SETTINGS.telegramUrl);
    fallback.searchParams.set('text', text);
    return { url: fallback.toString(), text };
  }
}

