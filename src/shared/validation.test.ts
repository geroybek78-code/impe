import test from 'node:test';
import assert from 'node:assert/strict';
import {
  asArray,
  buildBookingTelegramShare,
  DEFAULT_SITE_SETTINGS,
  filterToursList,
  formatPriceLabel,
  formatSecondaryPriceLabel,
  isSafeExternalUrl,
  isSafeImageSrc,
  isSafeTelHref,
  localizeBookingFieldErrors,
  normalizePaginatedToursResponse,
  normalizeSiteSettings,
  validateBookingInput,
  validateDestinationInput,
  validateHotelInput,
  validateNewsInput,
  validateOfferInput,
  validateReviewInput,
  validateSiteSettingsInput,
  validateTourInput,
} from './validation';
import {
  mapHotelToSupabaseRow,
  mapNewsToSupabaseRow,
  mapSupabaseHotelRow,
  mapSupabaseNewsRow,
  mapSupabaseSettingsRow,
  mapSupabaseTourRow,
  mapTourToSupabaseRow,
} from './mappers';
import type { Tour } from './types';
import {
  buildSeed350Tours,
  buildSeedDestinations,
  enrichHotelsWithTourMedia,
  extractTourIdPrefix,
  findSeedTourByIdOrSlug,
  getSeedDestinationsWithCounts,
  getSeedHotels,
  querySeedTours,
  sanitizePostgrestSearchQuery,
} from './catalog.ts';
import {
  CONFIRMATION_TOKEN_TTL_MS,
  checkRateLimit,
  generateBookingCredentials,
  getClientIp,
  isConfirmationTokenExpired,
  maskPersonName,
  resetRateLimitBuckets,
  verifyConfirmationTokenHash,
} from './rateLimit';

function makeSampleTour(overrides: Partial<Tour> = {}): Tour {
  return {
    id: 'IMP-001',
    slug: 'imp-001-dubai-sample',
    country: 'UAE',
    destination: 'Dubai',
    hotelName: 'Atlantis The Palm',
    hotelStars: 5,
    hotelPhotos: [],
    hotelGallery: [],
    hotelLocation: 'Palm Jumeirah, Dubai',
    latitude: 25.1304,
    longitude: 55.1171,
    officialWebsite: 'https://www.atlantis.com',
    durationNights: 7,
    departureCity: 'Toshkent (TAS)',
    departureDate: null,
    returnDate: null,
    availableDates: [],
    availablePlaces: null,
    price: null,
    pricePerPerson: null,
    priceForTwo: null,
    priceValidUntil: null,
    lastVerifiedAt: null,
    supplierInfo: null,
    currency: 'USD',
    priceStatus: 'on_request',
    mealPlan: 'BB',
    flightInfo: null,
    transferInfo: null,
    facilities: [],
    includedServices: [],
    excludedServices: [],
    descriptionUz: 'Tavsif',
    descriptionRu: 'Описание',
    descriptionEn: 'Description',
    verificationStatus: 'unverified',
    isAvailable: true,
    isFeatured: true,
    isSpecialOffer: false,
    specialOfferNote: null,
    sourceNote: 'Test',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

test('validateBookingInput accepts valid Uzbek booking details with adults and children', () => {
  const result = validateBookingInput({
    tourId: 'IMP-001',
    customerName: 'Dilshodbek Karimov',
    phoneNumber: '+998 88 999 00 15',
    adultsCount: 2,
    childrenCount: 1,
    departureDate: '2026-12-20',
    countrySnapshot: 'UAE',
    hotelSnapshot: 'Atlantis The Palm',
    message: 'Sea view room preferred',
  });

  assert.equal(result.ok, true);
  assert.equal(result.data?.adultsCount, 2);
  assert.equal(result.data?.childrenCount, 1);
  assert.equal(result.data?.travelersCount, 3);
  assert.equal(result.data?.countrySnapshot, 'UAE');
});

test('validateBookingInput rejects invalid phone, zero adults, and empty name', () => {
  const result = validateBookingInput({
    tourId: 'IMP-001',
    customerName: 'A',
    phoneNumber: '123',
    adultsCount: 0,
    childrenCount: -1,
    departureDate: 'invalid',
  });

  assert.equal(result.ok, false);
  assert.ok(result.errors.customerName);
  assert.ok(result.errors.phoneNumber);
  assert.ok(result.errors.adultsCount);
  assert.ok(result.errors.childrenCount);
  assert.ok(result.errors.departureDate);
});

test('URL and tel sanitization blocks javascript: and traversal payloads', () => {
  assert.equal(isSafeExternalUrl('https://t.me/Imperialtravel_Andijon'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeTelHref('tel:+998889990015'), true);
  assert.equal(isSafeTelHref('javascript:alert(1)'), false);
  assert.equal(isSafeImageSrc('/uploads/hotel-1.jpg'), true);
  assert.equal(isSafeImageSrc('/uploads/../secret.txt'), false);
  assert.equal(isSafeImageSrc('javascript:alert(1)'), false);
});

test('formatPriceLabel enforces "Narx so\'rov asosida" / "Price on request" whenever tour is unverified', () => {
  const unverifiedWithNumber = makeSampleTour({
    verificationStatus: 'unverified',
    priceStatus: 'verified',
    price: 2500,
  });
  assert.equal(formatPriceLabel(unverifiedWithNumber, 'uz'), "Narx so'rov asosida");
  assert.equal(formatPriceLabel(unverifiedWithNumber, 'ru'), 'Цена по запросу');
  assert.equal(formatPriceLabel(unverifiedWithNumber, 'en'), 'Price on request');

  const verifiedTour = makeSampleTour({
    verificationStatus: 'verified',
    priceStatus: 'verified',
    price: 2450,
    currency: 'USD',
  });
  assert.equal(formatPriceLabel(verifiedTour, 'uz'), '$2,450');
});

test('validateTourInput coerces unverified tours to priceStatus on_request and clears unverified prices', () => {
  const res = validateTourInput({
    id: 'IMP-101',
    country: 'Turkey',
    destination: 'Istanbul',
    hotelName: 'Ciragan Palace Kempinski',
    hotelStars: 5,
    durationNights: 5,
    verificationStatus: 'unverified',
    price: 1800,
    pricePerPerson: 900,
    priceForTwo: 1800,
    officialWebsite: 'https://www.kempinski.com',
  });
  assert.equal(res.ok, true);
  assert.equal(res.data?.priceStatus, 'on_request');
  assert.equal(res.data?.price, null);
  assert.equal(res.data?.pricePerPerson, null);
  assert.equal(res.data?.priceForTwo, null);
});

test('validateTourInput normalizes hotelGallery, facilities, availablePlaces, returnDate, and supplierInfo', () => {
  const res = validateTourInput({
    id: 'IMP-001',
    country: 'UAE',
    destination: 'Dubai',
    hotelName: 'Royal Atlantis',
    hotelStars: 5,
    durationNights: 7,
    departureDate: '2026-12-20',
    returnDate: '2026-12-27',
    availablePlaces: 12,
    facilities: ['Private beach', 'Infinity pool', 'Spa'],
    verificationStatus: 'verified',
    price: 3200,
    pricePerPerson: 1600,
    priceForTwo: 3200,
    priceValidUntil: '2026-12-18',
    lastVerifiedAt: '2026-12-05',
    supplierInfo: 'Official Hotel Contract #DXB-2026',
    currency: 'USD',
    hotelGallery: [
      { url: '/uploads/room.jpg', description: 'Suite', isMain: false },
      { url: '/uploads/facade.jpg', description: 'Beachfront facade', isMain: true },
    ],
  });
  assert.equal(res.ok, true);
  assert.equal(res.data?.hotelPhotos[0], '/uploads/facade.jpg');
  assert.equal(res.data?.hotelGallery[0].isMain, true);
  assert.equal(res.data?.hotelGallery[0].description, 'Beachfront facade');
  assert.equal(res.data?.hotelGallery[1].isMain, false);
  assert.equal(res.data?.returnDate, '2026-12-27');
  assert.equal(res.data?.availablePlaces, 12);
  assert.deepEqual(res.data?.facilities, ['Private beach', 'Infinity pool', 'Spa']);
  assert.equal(res.data?.pricePerPerson, 1600);
  assert.equal(res.data?.priceForTwo, 3200);
  assert.equal(res.data?.supplierInfo, 'Official Hotel Contract #DXB-2026');
});

test('validateReviewInput validates public and admin reviews with optional photo', () => {
  const bad = validateReviewInput({
    bookingCode: 'INVALID',
    tourId: 'IMP-001',
    authorName: 'Sardor',
    rating: 6,
    comment: 'Short',
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.bookingCode);
  assert.ok(bad.errors.rating);
  assert.ok(bad.errors.comment);

  const goodPublic = validateReviewInput({
    bookingCode: 'BK-9821AB',
    tourId: 'IMP-001',
    authorName: 'Sardor Alimov',
    rating: 5,
    comment: 'Hammasi shartnoma asosida aniq tashkil qilindi.',
  });
  assert.equal(goodPublic.ok, true);
  assert.equal(goodPublic.data?.isApproved, false);

  const goodAdmin = validateReviewInput(
    {
      authorName: 'Aziza Rasulova',
      rating: 5,
      comment: 'Mehmonxona va transfer xizmati shartnomaga to‘liq mos keldi.',
      photoUrl: '/uploads/client-trip.jpg',
      destinationNote: 'Dubai, UAE',
      isApproved: true,
    },
    { isAdmin: true }
  );
  assert.equal(goodAdmin.ok, true);
  assert.equal(goodAdmin.data?.isApproved, true);
  assert.equal(goodAdmin.data?.photoUrl, '/uploads/client-trip.jpg');
});

test('validateSiteSettingsInput enforces safe URLs and defaults', () => {
  const bad = validateSiteSettingsInput({
    telegramUrl: 'javascript:alert(1)',
  });
  assert.equal(bad.ok, false);

  const good = validateSiteSettingsInput({
    telegramUrl: DEFAULT_SITE_SETTINGS.telegramUrl,
    phoneDisplay: DEFAULT_SITE_SETTINGS.phoneDisplay,
    phoneHref: DEFAULT_SITE_SETTINGS.phoneHref,
    aboutTitleUz: 'Biz haqimizda — Yangilangan',
  });
  assert.equal(good.ok, true);
  assert.equal(good.data?.telegramUrl, 'https://t.me/Imperialtravel_Andijon');
  assert.equal(good.data?.phoneHref, 'tel:+998889990015');
  assert.equal(good.data?.aboutTitleUz, 'Biz haqimizda — Yangilangan');
});

test('filterToursList filters accurately by country, stars, mealPlan, and query', () => {
  const list = [
    makeSampleTour({ id: 'IMP-001', country: 'UAE', destination: 'Dubai', hotelName: 'Atlantis The Palm', hotelStars: 5, mealPlan: 'BB' }),
    makeSampleTour({ id: 'IMP-002', country: 'Turkey', destination: 'Antalya', hotelName: 'Regnum Carya', hotelStars: 5, mealPlan: 'UAI' }),
    makeSampleTour({ id: 'IMP-003', country: 'Turkey', destination: 'Istanbul', hotelName: 'Ciragan Palace Kempinski', hotelStars: 4, mealPlan: 'BB' }),
  ];

  const turkeyFiveStar = filterToursList(list, { country: 'Turkey', stars: 5 });
  assert.equal(turkeyFiveStar.length, 1);
  assert.equal(turkeyFiveStar[0].id, 'IMP-002');

  const searchDubai = filterToursList(list, { q: 'atlantis' });
  assert.equal(searchDubai.length, 1);
  assert.equal(searchDubai[0].id, 'IMP-001');
});

test('validateBookingInput validates optional customerEmail properly', () => {
  const bad = validateBookingInput({
    tourId: 'IMP-001',
    customerName: 'Dilshodbek',
    phoneNumber: '+998889990015',
    customerEmail: 'not-an-email',
    adultsCount: 2,
    childrenCount: 0,
    departureDate: '2026-12-20',
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.customerEmail);

  const good = validateBookingInput({
    tourId: 'IMP-001',
    customerName: 'Dilshodbek',
    phoneNumber: '+998889990015',
    customerEmail: 'client@example.com',
    adultsCount: 2,
    childrenCount: 0,
    departureDate: '2026-12-20',
  });
  assert.equal(good.ok, true);
  assert.equal(good.data?.customerEmail, 'client@example.com');
});

test('validateHotelInput & validateOfferInput validate schemas and block unsafe URLs', () => {
  const badHotel = validateHotelInput({
    name: 'Test Hotel',
    country: 'UAE',
    city: 'Dubai',
    officialWebsite: 'javascript:alert(1)',
  });
  assert.equal(badHotel.ok, false);

  const goodHotel = validateHotelInput({
    name: 'Atlantis The Palm',
    country: 'UAE',
    city: 'Dubai',
    stars: 5,
    isDemo: true,
    isPublished: true,
    officialWebsite: 'https://www.atlantis.com',
  });
  assert.equal(goodHotel.ok, true);
  assert.equal(goodHotel.data?.isDemo, true);

  const goodOffer = validateOfferInput({
    titleUz: 'Dubay Qishki Mavsum',
    badge: 'DEMO',
    country: 'UAE',
    discountText: 'Price on request',
    isDemo: true,
  });
  assert.equal(goodOffer.ok, true);
  assert.equal(goodOffer.data?.badge, 'DEMO');
});

test('validateTourInput supports dual USD/UZS rates, insuranceInfo, publicationStatus, and formatSecondaryPriceLabel', () => {
  const res = validateTourInput({
    id: 'IMP-005',
    title: 'Dubai Winter Exclusive',
    country: 'UAE',
    destination: 'Dubai',
    hotelName: 'Burj Al Arab',
    hotelStars: 5,
    durationNights: 7,
    verificationStatus: 'verified',
    publicationStatus: 'draft',
    price: 4200,
    priceUsd: 4200,
    priceUzs: 53800000,
    currency: 'USD',
    insuranceInfo: 'Comprehensive medical & trip cancellation',
  });
  assert.equal(res.ok, true);
  assert.equal(res.data?.publicationStatus, 'draft');
  assert.equal(res.data?.priceUzs, 53800000);
  assert.equal(res.data?.insuranceInfo, 'Comprehensive medical & trip cancellation');

  const secondary = formatSecondaryPriceLabel(makeSampleTour({
    verificationStatus: 'verified',
    priceStatus: 'verified',
    currency: 'USD',
    price: 4200,
    priceUzs: 53800000,
  }));
  assert.equal(secondary, '53,800,000 UZS');
});

test('validateNewsInput & validateDestinationInput enforce clean slugs and safe URLs', () => {
  const badNews = validateNewsInput({
    titleUz: 'News Item',
    imageUrl: 'javascript:alert(1)',
  });
  assert.equal(badNews.ok, false);

  const goodNews = validateNewsInput({
    titleUz: "Yozgi mavsum e'loni",
    titleEn: 'Summer Season Announcement',
    category: 'announcement',
    isDemo: true,
    isPublished: true,
    imageUrl: 'https://llkzwjseozndvsztqehn.supabase.co/storage/v1/object/public/images/news-1.jpg',
  });
  assert.equal(goodNews.ok, true);
  assert.equal(goodNews.data?.category, 'announcement');
  assert.equal(goodNews.data?.isDemo, true);

  const goodDest = validateDestinationInput({
    id: 'dubai',
    country: 'UAE',
    city: 'Dubai',
    region: 'Middle East',
    isPopular: true,
  });
  assert.equal(goodDest.ok, true);
  assert.equal(goodDest.data?.id, 'dubai');
});

test('PostgreSQL row mappers preserve camelCase <-> snake_case integrity', () => {
  const tour = makeSampleTour({
    verificationStatus: 'verified',
    priceStatus: 'verified',
    price: 2500,
    priceUsd: 2500,
    priceUzs: 32000000,
    insuranceInfo: 'Travel Insurance Included',
  });
  const row = mapTourToSupabaseRow(tour);
  const roundTrip = mapSupabaseTourRow(row);
  assert.equal(roundTrip.id, 'IMP-001');
  assert.equal(roundTrip.hotelName, 'Atlantis The Palm');
  assert.equal(roundTrip.priceUzs, 32000000);
  assert.equal(roundTrip.insuranceInfo, 'Travel Insurance Included');

  const hotelRow = mapHotelToSupabaseRow({
    id: 'htl-1',
    name: 'Regnum Carya',
    country: 'Turkey',
    city: 'Antalya',
    stars: 5,
    location: 'Belek',
    descriptionUz: 'Tavsif',
    descriptionRu: 'Описание',
    descriptionEn: 'Description',
    photos: [],
    facilities: ['Spa'],
    officialWebsite: 'https://regnumhotels.com',
    isDemo: true,
    isPublished: true,
  });
  const hotel = mapSupabaseHotelRow(hotelRow);
  assert.equal(hotel.officialWebsite, 'https://regnumhotels.com');

  const newsRow = mapNewsToSupabaseRow({
    id: 'n1',
    slug: 'n1',
    titleUz: 'Yangilik',
    titleRu: 'Новость',
    titleEn: 'News',
    summaryUz: 'Qisqacha',
    summaryRu: 'Кратко',
    summaryEn: 'Summary',
    bodyUz: 'Matn',
    bodyRu: 'Текст',
    bodyEn: 'Body',
    category: 'news',
    imageUrl: null,
    isPublished: true,
    isDemo: true,
    publishedAt: '2026-12-09T00:00:00.000Z',
  });
  const news = mapSupabaseNewsRow(newsRow);
  assert.equal(news.titleEn, 'News');

  const settings = mapSupabaseSettingsRow({
    id: 'default',
    payload: { ...DEFAULT_SITE_SETTINGS, siteName: 'IMPERIYA TEST' },
    updated_at: '2026-12-09T00:00:00.000Z',
  });
  assert.equal(settings.siteName, 'IMPERIYA TEST');
});

test('security helpers: booking confirmation tokens, timing-safe SHA-256 verification, PII masking, and rate limiting', () => {
  const creds = generateBookingCredentials();
  assert.match(creds.bookingCode, /^BK-[A-F0-9]{8}$/);
  assert.ok(creds.confirmationToken.length >= 30);
  assert.match(creds.confirmationTokenHash, /^[a-f0-9]{64}$/);
  assert.equal(verifyConfirmationTokenHash(creds.confirmationToken, creds.confirmationTokenHash), true);
  assert.equal(verifyConfirmationTokenHash('wrong-token-attempt', creds.confirmationTokenHash), false);
  assert.equal(verifyConfirmationTokenHash('', creds.confirmationTokenHash), false);

  assert.equal(maskPersonName('Dilshodbek Karimov'), 'D*****k K*****v');
  assert.equal(maskPersonName('Ali'), 'A*i');

  resetRateLimitBuckets();
  const baseNow = 1_700_000_000_000;
  assert.equal(checkRateLimit('test-bucket', '1.2.3.4', 2, 60_000, baseNow).allowed, true);
  assert.equal(checkRateLimit('test-bucket', '1.2.3.4', 2, 60_000, baseNow + 100).allowed, true);
  const blocked = checkRateLimit('test-bucket', '1.2.3.4', 2, 60_000, baseNow + 200);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 59);
  assert.equal(checkRateLimit('test-bucket', '1.2.3.4', 2, 60_000, baseNow + 60_001).allowed, true);

  assert.ok(creds.confirmationTokenExpiresAt);
  assert.equal(isConfirmationTokenExpired(creds.confirmationTokenExpiresAt), false);
  assert.equal(
    isConfirmationTokenExpired(new Date(baseNow - 1000).toISOString(), null, baseNow),
    true
  );
  assert.equal(isConfirmationTokenExpired('not-a-date', null, baseNow), true);
  assert.equal(
    isConfirmationTokenExpired(null, new Date(baseNow - CONFIRMATION_TOKEN_TTL_MS - 10).toISOString(), baseNow),
    true
  );
  assert.equal(
    isConfirmationTokenExpired(null, new Date(baseNow - 1000).toISOString(), baseNow),
    false
  );
});

test('validateBookingInput rejects impossible calendar dates and stale past dates', () => {
  const feb31 = validateBookingInput({
    tourId: 'IMP-001',
    customerName: 'Dilshodbek',
    phoneNumber: '+998889990015',
    adultsCount: 2,
    childrenCount: 0,
    departureDate: '2026-02-31',
  });
  assert.equal(feb31.ok, false);
  assert.ok(feb31.errors.departureDate);

  const month13 = validateBookingInput({
    tourId: 'IMP-001',
    customerName: 'Dilshodbek',
    phoneNumber: '+998889990015',
    adultsCount: 2,
    childrenCount: 0,
    departureDate: '2026-13-01',
  });
  assert.equal(month13.ok, false);

  const pastDate = validateBookingInput({
    tourId: 'IMP-001',
    customerName: 'Dilshodbek',
    phoneNumber: '+998889990015',
    adultsCount: 2,
    childrenCount: 0,
    departureDate: '2020-05-10',
  });
  assert.equal(pastDate.ok, false);
  assert.ok(pastDate.errors.departureDate);
});

test('getClientIp prefers trusted platform headers and ignores spoofed x-forwarded-for', () => {
  assert.equal(
    getClientIp({
      'x-vercel-forwarded-for': '203.0.113.50, 10.0.0.1',
      'x-forwarded-for': '198.51.100.99',
    }),
    '203.0.113.50'
  );
  assert.equal(
    getClientIp({
      'cf-connecting-ip': '2001:db8::1',
      'x-forwarded-for': '198.51.100.99',
    }),
    '2001:db8::1'
  );
  assert.equal(
    getClientIp(
      {
        'x-forwarded-for': '198.51.100.99',
      },
      '203.0.113.10'
    ),
    '203.0.113.10'
  );
  assert.equal(
    getClientIp(
      {
        'x-forwarded-for': 'spoofed-not-an-ip',
      },
      '127.0.0.1'
    ),
    '127.0.0.1'
  );
});

test('normalizeSiteSettings safely guards undefined, null, and corrupted partial inputs', () => {
  const fromUndefined = normalizeSiteSettings(undefined);
  assert.equal(fromUndefined.siteName, DEFAULT_SITE_SETTINGS.siteName);
  assert.equal(fromUndefined.telegramUrl, DEFAULT_SITE_SETTINGS.telegramUrl);
  assert.deepEqual(fromUndefined.enabledLanguages, ['uz', 'ru', 'en']);

  const fromNull = normalizeSiteSettings(null);
  assert.equal(fromNull.siteName, DEFAULT_SITE_SETTINGS.siteName);
  assert.ok(fromNull.heroTitleUz.length > 0);

  const fromCorrupted = normalizeSiteSettings({
    siteName: null,
    heroTitleUz: '   ',
    telegramUrl: 'javascript:alert(1)',
    phoneHref: 'javascript:alert(2)',
    enabledLanguages: ['invalid', 123],
    instagramUrl: 42,
  });
  assert.equal(fromCorrupted.siteName, DEFAULT_SITE_SETTINGS.siteName);
  assert.equal(fromCorrupted.heroTitleUz, DEFAULT_SITE_SETTINGS.heroTitleUz);
  assert.equal(fromCorrupted.telegramUrl, DEFAULT_SITE_SETTINGS.telegramUrl);
  assert.equal(fromCorrupted.phoneHref, DEFAULT_SITE_SETTINGS.phoneHref);
  assert.deepEqual(fromCorrupted.enabledLanguages, ['uz', 'ru', 'en']);
  assert.equal(fromCorrupted.instagramUrl, '');
});

test('asArray and normalizePaginatedToursResponse prevent non-iterable errors on missing or corrupted payloads', () => {
  assert.deepEqual(asArray(undefined), []);
  assert.deepEqual(asArray(null), []);
  assert.deepEqual(asArray('not-an-array'), []);
  assert.deepEqual(asArray({ items: [] }), []);
  assert.deepEqual(asArray([1, 2]), [1, 2]);

  const fromEmpty = normalizePaginatedToursResponse({}, 6);
  assert.deepEqual(fromEmpty, {
    items: [],
    total: 0,
    page: 1,
    limit: 6,
    totalPages: 1,
    verifiedTotal: 0,
  });

  const fromNull = normalizePaginatedToursResponse(null, 4);
  assert.equal(Array.isArray(fromNull.items), true);
  assert.equal(fromNull.items.length, 0);
  assert.equal(fromNull.limit, 4);

  const sampleTour = makeSampleTour();
  const fromCorrupted = normalizePaginatedToursResponse(
    {
      items: [sampleTour, null, 'bad-entry', 42],
      total: 'invalid',
      page: -5,
      limit: 'NaN',
      totalPages: 0,
      verifiedTotal: 'bad',
    },
    12
  );
  assert.equal(fromCorrupted.items.length, 1);
  assert.equal(fromCorrupted.items[0].id, 'IMP-001');
  assert.equal(fromCorrupted.total, 1);
  assert.equal(fromCorrupted.page, 1);
  assert.equal(fromCorrupted.limit, 12);
  assert.equal(fromCorrupted.totalPages, 1);
  assert.equal(fromCorrupted.verifiedTotal, 0);
  // Spreading items must never throw TypeError: ... is not iterable
  assert.equal([...fromNull.items, ...fromEmpty.items, ...fromCorrupted.items].length, 1);
});

test('seedCatalog provides 26 countries, 30 destinations, and 364 tours without invented prices or hotel photos', () => {
  const destinations = buildSeedDestinations();
  const tours = buildSeed350Tours();
  const destCountries = new Set(destinations.map((d) => d.country));
  const tourCountries = new Set(tours.map((t) => t.country));

  assert.equal(destCountries.size, 26);
  assert.equal(tourCountries.size, 26);
  assert.equal(destinations.length, 30);
  assert.equal(tours.length, 364);

  for (const tour of tours) {
    assert.equal(tour.price, null);
    assert.equal(tour.priceStatus, 'on_request');
    assert.equal(tour.verificationStatus, 'unverified');
    assert.deepEqual(tour.hotelPhotos, []);
    assert.deepEqual(tour.hotelGallery, []);
  }
});

test('fallback catalog helpers querySeedTours, getSeedDestinationsWithCounts, and findSeedTourByIdOrSlug work identically to API', () => {
  const dests = getSeedDestinationsWithCounts();
  assert.equal(dests.length, 30);
  const totalFromDests = dests.reduce((sum, d) => sum + (d.tourCount || 0), 0);
  assert.equal(totalFromDests, 364);

  const page1 = querySeedTours({ page: 1, limit: 12 });
  assert.equal(page1.total, 364);
  assert.equal(page1.items.length, 12);
  assert.equal(page1.totalPages, Math.ceil(364 / 12));

  const austria = querySeedTours({ country: 'Austria', page: 1, limit: 20 });
  assert.ok(austria.total > 0);
  assert.ok(austria.items.every((t) => t.country === 'Austria'));

  const foundById = findSeedTourByIdOrSlug('imp-001');
  assert.ok(foundById);
  assert.equal(foundById.id, 'IMP-001');

  const foundBySlug = findSeedTourByIdOrSlug(foundById.slug);
  assert.ok(foundBySlug);
  assert.equal(foundBySlug.id, 'IMP-001');

  const foundByRenamedSlug = findSeedTourByIdOrSlug('imp-001-dubai-old-renamed-slug');
  assert.ok(foundByRenamedSlug);
  assert.equal(foundByRenamedSlug.id, 'IMP-001');
});

test('extractTourIdPrefix, sanitizePostgrestSearchQuery, enrichHotelsWithTourMedia, and localizeBookingFieldErrors', () => {
  assert.equal(extractTourIdPrefix('imp-001-dubai-atlantis-the-palm'), 'IMP-001');
  assert.equal(extractTourIdPrefix('IMP-245'), 'IMP-245');
  assert.equal(extractTourIdPrefix('dubai-hotel'), null);

  assert.equal(sanitizePostgrestSearchQuery("Claridge's (London), 5*"), 'Claridge s London 5');

  const seedHotels = getSeedHotels().slice(0, 3);
  const enriched = enrichHotelsWithTourMedia(seedHotels, [
    {
      id: 'IMP-001',
      slug: 'imp-001-dubai-atlantis',
      hotelName: `${seedHotels[0].name} (7 kecha · BB)`,
      country: seedHotels[0].country,
      hotelPhotos: ['/uploads/atlantis-real.jpg'],
      hotelGallery: [{ url: '/uploads/atlantis-real.jpg', isMain: true }],
    },
  ]);
  assert.deepEqual(enriched[0].photos, ['/uploads/atlantis-real.jpg']);
  assert.equal(enriched[0].matchedTourId, 'IMP-001');
  assert.equal(enriched[0].matchedTourSlug, 'imp-001-dubai-atlantis');
  assert.deepEqual(enriched[1].photos, []);

  const localizedUz = localizeBookingFieldErrors(
    { customerName: 'eng', departureDate: 'eng' },
    'uz'
  );
  assert.ok(localizedUz.customerName.includes('Ism'));
  assert.ok(localizedUz.departureDate.includes("Jo'nash"));

  const share = buildBookingTelegramShare('https://t.me/Imperialtravel_Andijon', {
    bookingCode: 'BK-998877',
    tourId: 'IMP-001',
    hotelName: 'Atlantis The Palm',
    country: 'UAE',
    destination: 'Dubai',
    departureDate: '2026-12-28',
    adultsCount: 2,
    childrenCount: 1,
    customerName: 'Sardorbek Karimov',
    phoneNumber: '+998 88 999 00 15',
    customerEmail: 'sardor@gmail.com',
    message: 'Sea view room',
    lang: 'uz',
  });
  assert.ok(share.url.startsWith('https://t.me/Imperialtravel_Andijon?text='));
  assert.ok(share.text.includes('BK-998877'));
  assert.ok(share.text.includes('IMP-001'));
  assert.ok(share.text.includes('UAE · Dubai'));
  assert.ok(share.text.includes('sardor@gmail.com'));
  assert.ok(share.text.includes('+998 88 999 00 15'));
  assert.ok(share.text.includes('2026-12-28'));

  const unsafeShare = buildBookingTelegramShare('javascript:alert(1)', {
    tourId: 'IMP-002',
    departureDate: '2026-12-29',
    adultsCount: 1,
    childrenCount: 0,
    customerName: 'Ali',
    phoneNumber: '+998901234567',
    lang: 'en',
  });
  assert.ok(unsafeShare.url.startsWith('https://t.me/Imperialtravel_Andijon?text='));
});


