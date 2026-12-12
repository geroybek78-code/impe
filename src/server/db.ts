import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { buildSeed350Tours, buildSeedDestinations } from '../shared/catalog.ts';
import {
  generateBookingCredentials,
  isConfirmationTokenExpired,
  maskPersonName,
  verifyConfirmationTokenHash,
  type RateLimitResult,
} from '../shared/rateLimit.ts';
import type {
  AdminStats,
  Booking,
  BookingStatus,
  CatalogFilters,
  Destination,
  Hotel,
  MediaCategory,
  MediaItem,
  NewsCategory,
  NewsItem,
  Offer,
  PaginatedToursResponse,
  PublicationStatus,
  PublicBookingConfirmation,
  Review,
  SiteSettings,
  Tour,
} from '../shared/types.ts';
import { DEFAULT_SITE_SETTINGS, normalizeHotelGallery, slugifyTour } from '../shared/validation.ts';

const dbPath = path.resolve(process.env.SQLITE_DB_PATH || 'data/imperiya.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

const dbEmitter = new EventEmitter();
dbEmitter.setMaxListeners(100);

export interface DbChangeEvent {
  entity:
    | 'tours'
    | 'hotels'
    | 'offers'
    | 'news'
    | 'destinations'
    | 'reviews'
    | 'settings'
    | 'media'
    | 'bookings';
  action: 'upsert' | 'delete' | 'status';
  id?: string;
  at: string;
}

export function emitDbChange(event: Omit<DbChangeEvent, 'at'>): void {
  dbEmitter.emit('change', {
    ...event,
    at: new Date().toISOString(),
  } satisfies DbChangeEvent);
}

export function subscribeDbChanges(listener: (event: DbChangeEvent) => void): () => void {
  dbEmitter.on('change', listener);
  return () => dbEmitter.off('change', listener);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS destinations (
    id TEXT PRIMARY KEY,
    country TEXT NOT NULL,
    city TEXT NOT NULL,
    region TEXT NOT NULL,
    description_uz TEXT NOT NULL,
    description_ru TEXT NOT NULL,
    description_en TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    cover_image_url TEXT,
    category TEXT NOT NULL,
    is_popular INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS hotels (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    city TEXT NOT NULL,
    stars INTEGER NOT NULL DEFAULT 5,
    location TEXT NOT NULL DEFAULT '',
    description_uz TEXT NOT NULL DEFAULT '',
    description_ru TEXT NOT NULL DEFAULT '',
    description_en TEXT NOT NULL DEFAULT '',
    photos_json TEXT NOT NULL DEFAULT '[]',
    facilities_json TEXT NOT NULL DEFAULT '[]',
    official_website TEXT NOT NULL DEFAULT '',
    is_demo INTEGER NOT NULL DEFAULT 1,
    is_published INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS offers (
    id TEXT PRIMARY KEY,
    title_uz TEXT NOT NULL,
    title_ru TEXT NOT NULL,
    title_en TEXT NOT NULL,
    badge TEXT NOT NULL DEFAULT 'DEMO',
    country TEXT NOT NULL DEFAULT '',
    destination TEXT NOT NULL DEFAULT '',
    discount_text TEXT NOT NULL DEFAULT '',
    valid_until TEXT,
    description_uz TEXT NOT NULL DEFAULT '',
    description_ru TEXT NOT NULL DEFAULT '',
    description_en TEXT NOT NULL DEFAULT '',
    image_url TEXT,
    tour_id TEXT,
    is_published INTEGER NOT NULL DEFAULT 1,
    is_demo INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS media_items (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL DEFAULT 'general',
    alt_text TEXT NOT NULL DEFAULT '',
    size_bytes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS news (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title_uz TEXT NOT NULL,
    title_ru TEXT NOT NULL DEFAULT '',
    title_en TEXT NOT NULL DEFAULT '',
    summary_uz TEXT NOT NULL DEFAULT '',
    summary_ru TEXT NOT NULL DEFAULT '',
    summary_en TEXT NOT NULL DEFAULT '',
    body_uz TEXT NOT NULL DEFAULT '',
    body_ru TEXT NOT NULL DEFAULT '',
    body_en TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'news',
    image_url TEXT,
    is_published INTEGER NOT NULL DEFAULT 1,
    is_demo INTEGER NOT NULL DEFAULT 1,
    published_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tours (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL,
    destination TEXT NOT NULL,
    hotel_name TEXT NOT NULL,
    hotel_stars INTEGER NOT NULL,
    hotel_photos_json TEXT NOT NULL,
    hotel_gallery_json TEXT NOT NULL DEFAULT '[]',
    tour_photos_json TEXT NOT NULL DEFAULT '[]',
    hotel_location TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    official_website TEXT NOT NULL,
    duration_nights INTEGER NOT NULL,
    departure_city TEXT NOT NULL,
    departure_date TEXT,
    return_date TEXT,
    available_dates_json TEXT NOT NULL,
    available_places INTEGER,
    price REAL,
    price_usd REAL,
    price_uzs REAL,
    price_per_person REAL,
    price_for_two REAL,
    price_valid_until TEXT,
    last_verified_at TEXT,
    supplier_info TEXT,
    currency TEXT NOT NULL,
    price_status TEXT NOT NULL,
    meal_plan TEXT NOT NULL,
    flight_info TEXT,
    transfer_info TEXT,
    insurance_info TEXT,
    facilities_json TEXT NOT NULL DEFAULT '[]',
    included_services_json TEXT NOT NULL,
    excluded_services_json TEXT NOT NULL,
    description_uz TEXT NOT NULL,
    description_ru TEXT NOT NULL,
    description_en TEXT NOT NULL,
    verification_status TEXT NOT NULL,
    publication_status TEXT NOT NULL DEFAULT 'published',
    is_available INTEGER NOT NULL DEFAULT 1,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_special_offer INTEGER NOT NULL DEFAULT 0,
    special_offer_note TEXT,
    source_note TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_tours_country ON tours(country);
  CREATE INDEX IF NOT EXISTS idx_tours_destination ON tours(destination);
  CREATE INDEX IF NOT EXISTS idx_tours_stars ON tours(hotel_stars);
  CREATE INDEX IF NOT EXISTS idx_tours_meal ON tours(meal_plan);
  CREATE INDEX IF NOT EXISTS idx_tours_verif ON tours(verification_status);

  CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    booking_code TEXT NOT NULL UNIQUE,
    confirmation_token_hash TEXT,
    confirmation_token_expires_at TEXT,
    tour_id TEXT NOT NULL,
    tour_title_snapshot TEXT NOT NULL,
    country_snapshot TEXT NOT NULL DEFAULT '',
    hotel_snapshot TEXT NOT NULL DEFAULT '',
    customer_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    customer_email TEXT NOT NULL DEFAULT '',
    adults_count INTEGER NOT NULL DEFAULT 1,
    children_count INTEGER NOT NULL DEFAULT 0,
    travelers_count INTEGER NOT NULL,
    departure_date TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    booking_code TEXT NOT NULL,
    tour_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    photo_url TEXT,
    destination_note TEXT,
    is_approved INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    payload_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rate_limits (
    bucket TEXT NOT NULL,
    key TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 1,
    reset_at INTEGER NOT NULL,
    PRIMARY KEY (bucket, key)
  );
`);

export function checkLocalRateLimit(
  bucketName: string,
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): RateLimitResult {
  const safeBucket = bucketName.slice(0, 64);
  const safeKey = key.slice(0, 128);
  const safeWindow = Math.max(1000, windowMs);

  db.exec('BEGIN IMMEDIATE');
  try {
    const existing = db
      .prepare('SELECT count, reset_at FROM rate_limits WHERE bucket = ? AND key = ?')
      .get(safeBucket, safeKey) as { count: number; reset_at: number } | undefined;

    if (!existing || existing.reset_at <= now) {
      const resetAt = now + safeWindow;
      db.prepare(
        `INSERT INTO rate_limits (bucket, key, count, reset_at)
         VALUES (?, ?, 1, ?)
         ON CONFLICT(bucket, key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`
      ).run(safeBucket, safeKey, resetAt);
      db.exec('COMMIT');
      return {
        allowed: true,
        remaining: Math.max(0, limit - 1),
        retryAfterSeconds: Math.max(1, Math.ceil(safeWindow / 1000)),
      };
    }

    if (existing.count >= limit) {
      db.exec('COMMIT');
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.reset_at - now) / 1000)),
      };
    }

    const nextCount = existing.count + 1;
    db.prepare('UPDATE rate_limits SET count = ? WHERE bucket = ? AND key = ?').run(
      nextCount,
      safeBucket,
      safeKey
    );
    db.exec('COMMIT');
    return {
      allowed: true,
      remaining: Math.max(0, limit - nextCount),
      retryAfterSeconds: Math.max(1, Math.ceil((existing.reset_at - now) / 1000)),
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors
    }
    throw err;
  }
}

function ensureColumnMigrations(tableName: string, additions: Array<[string, string]>): void {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));
  for (const [colName, colDef] of additions) {
    if (!existing.has(colName)) {
      db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef};`);
    }
  }
}

ensureColumnMigrations('tours', [
  ['title', "TEXT NOT NULL DEFAULT ''"],
  ['hotel_gallery_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['tour_photos_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['return_date', 'TEXT'],
  ['available_places', 'INTEGER'],
  ['price_usd', 'REAL'],
  ['price_uzs', 'REAL'],
  ['price_per_person', 'REAL'],
  ['price_for_two', 'REAL'],
  ['price_valid_until', 'TEXT'],
  ['last_verified_at', 'TEXT'],
  ['supplier_info', 'TEXT'],
  ['insurance_info', 'TEXT'],
  ['facilities_json', "TEXT NOT NULL DEFAULT '[]'"],
  ['publication_status', "TEXT NOT NULL DEFAULT 'published'"],
]);

ensureColumnMigrations('bookings', [
  ['confirmation_token_hash', 'TEXT'],
  ['confirmation_token_expires_at', 'TEXT'],
  ['country_snapshot', "TEXT NOT NULL DEFAULT ''"],
  ['hotel_snapshot', "TEXT NOT NULL DEFAULT ''"],
  ['customer_email', "TEXT NOT NULL DEFAULT ''"],
  ['adults_count', 'INTEGER NOT NULL DEFAULT 1'],
  ['children_count', 'INTEGER NOT NULL DEFAULT 0'],
]);

ensureColumnMigrations('reviews', [
  ['photo_url', 'TEXT'],
  ['destination_note', 'TEXT'],
]);

function seedIfEmpty(): void {
  const destinations = buildSeedDestinations();
  const destCountRow = db.prepare('SELECT COUNT(*) as cnt FROM destinations').get() as { cnt: number };
  if (destCountRow.cnt < destinations.length) {
    const insertDest = db.prepare(`
      INSERT OR IGNORE INTO destinations (
        id, country, city, region, description_uz, description_ru, description_en,
        latitude, longitude, cover_image_url, category, is_popular
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const d of destinations) {
        insertDest.run(
          d.id,
          d.country,
          d.city,
          d.region,
          d.descriptionUz,
          d.descriptionRu,
          d.descriptionEn,
          d.latitude,
          d.longitude,
          d.coverImageUrl,
          d.category,
          d.isPopular ? 1 : 0
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const tours = buildSeed350Tours();
  const tourCountRow = db.prepare('SELECT COUNT(*) as cnt FROM tours').get() as { cnt: number };
  if (tourCountRow.cnt < tours.length) {
    const insertTour = db.prepare(`
      INSERT OR IGNORE INTO tours (
        id, slug, title, country, destination, hotel_name, hotel_stars, hotel_photos_json, hotel_gallery_json,
        tour_photos_json, hotel_location, latitude, longitude, official_website, duration_nights,
        departure_city, departure_date, return_date, available_dates_json, available_places, price,
        price_usd, price_uzs, price_per_person, price_for_two, price_valid_until, last_verified_at, supplier_info,
        currency, price_status, meal_plan, flight_info, transfer_info, insurance_info,
        facilities_json, included_services_json, excluded_services_json,
        description_uz, description_ru, description_en,
        verification_status, publication_status, is_available, is_featured, is_special_offer,
        special_offer_note, source_note, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec('BEGIN');
    try {
      for (const t of tours) {
        insertTour.run(
          t.id,
          t.slug,
          `${t.hotelName} — ${t.destination}`,
          t.country,
          t.destination,
          t.hotelName,
          t.hotelStars,
          JSON.stringify(t.hotelPhotos),
          JSON.stringify(t.hotelGallery),
          JSON.stringify([]),
          t.hotelLocation,
          t.latitude,
          t.longitude,
          t.officialWebsite,
          t.durationNights,
          t.departureCity,
          t.departureDate,
          t.returnDate,
          JSON.stringify(t.availableDates),
          t.availablePlaces,
          t.price,
          null,
          null,
          t.pricePerPerson,
          t.priceForTwo,
          t.priceValidUntil,
          t.lastVerifiedAt,
          t.supplierInfo,
          t.currency,
          t.priceStatus,
          t.mealPlan,
          t.flightInfo,
          t.transferInfo,
          null,
          JSON.stringify(t.facilities),
          JSON.stringify(t.includedServices),
          JSON.stringify(t.excludedServices),
          t.descriptionUz,
          t.descriptionRu,
          t.descriptionEn,
          t.verificationStatus,
          'published',
          t.isAvailable ? 1 : 0,
          t.isFeatured ? 1 : 0,
          t.isSpecialOffer ? 1 : 0,
          t.specialOfferNote,
          t.sourceNote,
          t.updatedAt
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const hotelCountRow = db.prepare('SELECT COUNT(*) as cnt FROM hotels').get() as { cnt: number };
  if (hotelCountRow.cnt === 0) {
    const sampleRows = db
      .prepare('SELECT id, hotel_name, country, destination, hotel_stars, hotel_location, official_website, hotel_photos_json, facilities_json, description_uz, description_ru, description_en FROM tours ORDER BY id ASC LIMIT 24')
      .all() as Array<Record<string, unknown>>;
    const insertHotel = db.prepare(`
      INSERT INTO hotels (
        id, name, country, city, stars, location, description_uz, description_ru, description_en,
        photos_json, facilities_json, official_website, is_demo, is_published, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)
    `);
    const now = new Date().toISOString();
    const seenNames = new Set<string>();
    db.exec('BEGIN');
    try {
      for (const row of sampleRows) {
        const name = String(row.hotel_name);
        if (seenNames.has(name.toLowerCase())) continue;
        seenNames.add(name.toLowerCase());
        const id = `htl-${String(row.id).toLowerCase()}`;
        insertHotel.run(
          id,
          name,
          String(row.country),
          String(row.destination),
          Number(row.hotel_stars || 5),
          String(row.hotel_location || ''),
          String(row.description_uz || ''),
          String(row.description_ru || ''),
          String(row.description_en || ''),
          String(row.hotel_photos_json || '[]'),
          String(row.facilities_json || '[]'),
          String(row.official_website || ''),
          now
        );
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  const offerCountRow = db.prepare('SELECT COUNT(*) as cnt FROM offers').get() as { cnt: number };
  if (offerCountRow.cnt === 0) {
    const now = new Date().toISOString();
    const insertOffer = db.prepare(`
      INSERT INTO offers (
        id, title_uz, title_ru, title_en, badge, country, destination, discount_text, valid_until,
        description_uz, description_ru, description_en, image_url, tour_id, is_published, is_demo, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?)
    `);
    insertOffer.run(
      'off-demo-dubai',
      'Dubay individual so‘rov paketi',
      'Индивидуальный запрос в Дубай',
      'Dubai Bespoke Inquiry Offer',
      'PREMIUM',
      'UAE',
      'Dubai',
      "So'rov asosida",
      null,
      "Aniq mavjudlik va narx administrator tomonidan rasmiy hamkorlar orqali tasdiqlanadi.",
      'Точная стоимость и наличие мест подтверждаются администратором по запросу.',
      'Live rates and room inventory are confirmed directly by our concierge team.',
      '/src/assets/images/dest_dubai_skyline_1796466861141.jpg',
      'IMP-001',
      now
    );
    insertOffer.run(
      'off-demo-maldives',
      'Maldiv orollari — villa so‘rovi',
      'Мальдивы — запрос на виллу',
      'Maldives Water Villa Inquiry',
      'VIP',
      'Maldives',
      'Malé Atolls',
      "So'rov asosida",
      null,
      "Gidrosamolyot transferi va mavsumiy tariflar shaxsiy so'rov orqali hisoblanadi.",
      'Гидросамолёт и сезонные тарифы рассчитываются по индивидуальному запросу.',
      'Seaplane transfers and seasonal villa rates are quoted upon request.',
      '/src/assets/images/dest_maldives_atoll_1796466861070.jpg',
      'IMP-041',
      now
    );
    insertOffer.run(
      'off-demo-istanbul',
      'Istanbul va Antaliya mavsumiy paket',
      'Стамбул и Анталия — сезонный пакет',
      'Istanbul & Antalya Seasonal Package',
      'TOP',
      'Turkey',
      'Antalya',
      "So'rov asosida",
      null,
      "Oilaviy joylashuv va UAI shartlari bron so'rovi bo'yicha tasdiqlanadi.",
      'Семейное размещение и тариф UAI подтверждаются при оформлении заявки.',
      'Family room allocation and meal plans are verified upon inquiry.',
      '/src/assets/images/dest_antalya_coast_1796466861191.jpg',
      'IMP-015',
      now
    );
  }

  const newsCountRow = db.prepare('SELECT COUNT(*) as cnt FROM news').get() as { cnt: number };
  if (newsCountRow.cnt === 0) {
    const now = new Date().toISOString();
    const publishDate = now.slice(0, 10);
    const insertNews = db.prepare(`
      INSERT INTO news (
        id, slug, title_uz, title_ru, title_en,
        summary_uz, summary_ru, summary_en,
        body_uz, body_ru, body_en,
        category, image_url, is_published, is_demo, published_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
    `);
    insertNews.run(
      'news-demo-concierge',
      'imp-concierge-transparent-pricing',
      "Yangi mavsum uchun shaffof bron qilish standarti",
      'Прозрачный стандарт бронирования нового сезона',
      'Transparent Booking Standard for the New Season',
      "Har bir yo'nalish bo'yicha narx va parvoz jadvali rasmiy hamkorlar tasdig'idan keyin chiqariladi.",
      'Стоимость и расписание перелётов публикуются только после официального подтверждения.',
      'Flight schedules and package prices are published only after direct verification.',
      "IMPERIYA TRAVEL.UZ barcha turlar va mehmonxonalar bo'yicha mijozlarga bevosita Telegram (@Imperialtravel_Andijon) va telefon orqali aniq hisob-kitob taqdim etadi.",
      'IMPERIYA TRAVEL.UZ предоставляет клиентам подтверждённые тарифы и условия через Telegram (@Imperialtravel_Andijon) и телефонную линию.',
      'IMPERIYA TRAVEL.UZ confirms real availability and partner rates directly via Telegram (@Imperialtravel_Andijon) and concierge phone before issuing final pricing.',
      'announcement',
      '/src/assets/images/dest_dubai_skyline_1796466861141.jpg',
      publishDate,
      now
    );
    insertNews.run(
      'news-demo-destinations',
      'international-routes-2026',
      "26 ta davlat va 364 ta tur katalogi yangilandi",
      'Обновлён каталог 26 стран и 364 туров',
      '26 Countries & 364 Tour Packages Catalog Updated',
      "BAA, Turkiya, Maldiv orollari, Yevropa va Osiyo mehmonxona pasportlari katalogda jamlandi.",
      'В каталоге собраны паспорта отелей ОАЭ, Турции, Мальдив, Европы и Азии.',
      'Updated destination passports across 26 countries in the UAE, Turkey, Maldives, Europe, and Asia.',
      "Mijozlar saytdan yo'nalish, mehmonxona va sanani tanlab, noyob bron kodi (BK-...) olishlari mumkin.",
      'Клиенты могут выбрать направление, отель и даты и получить уникальный код заявки (BK-...).',
      'Travelers can browse destinations, shortlist hotels, and receive a tracked BK- booking confirmation reference.',
      'news',
      '/src/assets/images/dest_swiss_alps_1796466862069.jpg',
      publishDate,
      now
    );
  }

  // Repair legacy broken seeded image URLs in existing local databases without overwriting admin uploads
  const legacyUrlRepairs: Array<[string, string]> = [
    [
      '/src/assets/images/dest_dubai_luxury_1796466862141.jpg',
      '/src/assets/images/dest_dubai_skyline_1796466861141.jpg',
    ],
    [
      '/src/assets/images/dest_maldives_1796466862629.jpg',
      '/src/assets/images/dest_maldives_atoll_1796466861070.jpg',
    ],
    [
      '/src/assets/images/dest_turkey_antalya_1796466860869.jpg',
      '/src/assets/images/dest_antalya_coast_1796466861191.jpg',
    ],
  ];
  for (const [badUrl, fixedUrl] of legacyUrlRepairs) {
    db.prepare('UPDATE offers SET image_url = ? WHERE image_url = ?').run(fixedUrl, badUrl);
    db.prepare('UPDATE news SET image_url = ? WHERE image_url = ?').run(fixedUrl, badUrl);
  }

  // Clean legacy DEMO tags on the initial seeded offers/news without touching custom admin rows
  db.prepare(
    `UPDATE offers
     SET title_uz = REPLACE(title_uz, ' (DEMO)', ''),
         title_ru = REPLACE(title_ru, ' (DEMO)', ''),
         title_en = REPLACE(title_en, ' (DEMO)', ''),
         badge = CASE WHEN badge = 'DEMO' THEN 'PREMIUM' ELSE badge END,
         is_demo = 0
     WHERE id IN ('off-demo-dubai', 'off-demo-maldives', 'off-demo-istanbul')
       AND (badge = 'DEMO' OR title_uz LIKE '%(DEMO)%')`
  ).run();
  db.prepare(
    `UPDATE news
     SET title_uz = REPLACE(REPLACE(title_uz, ' (DEMO)', ''), '25+ xalqaro yo''nalish katalogi yangilandi', '26 ta davlat va 364 ta tur katalogi yangilandi'),
         title_ru = REPLACE(REPLACE(title_ru, ' (DEMO)', ''), 'Обновлён каталог 25+ международных направлений', 'Обновлён каталог 26 стран и 364 туров'),
         title_en = REPLACE(REPLACE(title_en, ' (DEMO)', ''), '25+ International Destinations Directory Updated', '26 Countries & 364 Tour Packages Catalog Updated'),
         slug = CASE WHEN slug = 'international-routes-2026-demo' THEN 'international-routes-2026' ELSE slug END,
         is_demo = 0
     WHERE id IN ('news-demo-concierge', 'news-demo-destinations')
       AND (is_demo = 1 OR title_uz LIKE '%(DEMO)%')`
  ).run();
}

seedIfEmpty();

function safeJsonArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function safeJsonUnknownArray(raw: unknown): unknown[] {
  if (typeof raw !== 'string' || !raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapTourRow(row: Record<string, unknown>): Tour {
  const rawPhotos = safeJsonArray((row.hotel_photos_json as string) ?? null);
  const rawGallery = safeJsonUnknownArray(row.hotel_gallery_json);
  const { hotelGallery, hotelPhotos } = normalizeHotelGallery(rawGallery, rawPhotos);
  const verificationStatus = String(row.verification_status) as Tour['verificationStatus'];
  const pubStatus = row.publication_status === 'draft' ? 'draft' : 'published';

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: row.title ? String(row.title) : `${String(row.hotel_name)} — ${String(row.destination)}`,
    country: String(row.country),
    destination: String(row.destination),
    hotelName: String(row.hotel_name),
    hotelStars: Number(row.hotel_stars),
    hotelPhotos,
    hotelGallery,
    tourPhotos: safeJsonArray((row.tour_photos_json as string) ?? null),
    hotelLocation: String(row.hotel_location),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    officialWebsite: String(row.official_website),
    durationNights: Number(row.duration_nights),
    departureCity: String(row.departure_city),
    departureDate: row.departure_date ? String(row.departure_date) : null,
    returnDate: row.return_date ? String(row.return_date) : null,
    availableDates: safeJsonArray((row.available_dates_json as string) ?? null),
    availablePlaces:
      row.available_places !== null && row.available_places !== undefined
        ? Number(row.available_places)
        : null,
    price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
    priceUsd: row.price_usd !== null && row.price_usd !== undefined ? Number(row.price_usd) : null,
    priceUzs: row.price_uzs !== null && row.price_uzs !== undefined ? Number(row.price_uzs) : null,
    pricePerPerson:
      row.price_per_person !== null && row.price_per_person !== undefined
        ? Number(row.price_per_person)
        : null,
    priceForTwo:
      row.price_for_two !== null && row.price_for_two !== undefined
        ? Number(row.price_for_two)
        : null,
    priceValidUntil: row.price_valid_until ? String(row.price_valid_until) : null,
    lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
    supplierInfo: row.supplier_info ? String(row.supplier_info) : null,
    currency: String(row.currency) as Tour['currency'],
    priceStatus: String(row.price_status) as Tour['priceStatus'],
    mealPlan: String(row.meal_plan) as Tour['mealPlan'],
    flightInfo: row.flight_info ? String(row.flight_info) : null,
    transferInfo: row.transfer_info ? String(row.transfer_info) : null,
    insuranceInfo: row.insurance_info ? String(row.insurance_info) : null,
    facilities: safeJsonArray((row.facilities_json as string) ?? null),
    includedServices: safeJsonArray((row.included_services_json as string) ?? null),
    excludedServices: safeJsonArray((row.excluded_services_json as string) ?? null),
    descriptionUz: String(row.description_uz),
    descriptionRu: String(row.description_ru),
    descriptionEn: String(row.description_en),
    verificationStatus,
    publicationStatus: pubStatus as PublicationStatus,
    isDemo: verificationStatus !== 'verified',
    isAvailable: Boolean(row.is_available),
    isFeatured: Boolean(row.is_featured),
    isSpecialOffer: Boolean(row.is_special_offer),
    specialOfferNote: row.special_offer_note ? String(row.special_offer_note) : null,
    sourceNote: String(row.source_note),
    updatedAt: String(row.updated_at),
  };
}

function mapHotelRow(row: Record<string, unknown>): Hotel {
  return {
    id: String(row.id),
    name: String(row.name),
    country: String(row.country),
    city: String(row.city),
    stars: Number(row.stars),
    location: String(row.location || ''),
    descriptionUz: String(row.description_uz || ''),
    descriptionRu: String(row.description_ru || ''),
    descriptionEn: String(row.description_en || ''),
    photos: safeJsonArray((row.photos_json as string) ?? null),
    facilities: safeJsonArray((row.facilities_json as string) ?? null),
    officialWebsite: String(row.official_website || ''),
    isDemo: Boolean(row.is_demo),
    isPublished: Boolean(row.is_published),
    updatedAt: String(row.updated_at),
  };
}

function mapOfferRow(row: Record<string, unknown>): Offer {
  return {
    id: String(row.id),
    titleUz: String(row.title_uz),
    titleRu: String(row.title_ru),
    titleEn: String(row.title_en),
    badge: String(row.badge || 'PREMIUM'),
    country: String(row.country || ''),
    destination: String(row.destination || ''),
    discountText: String(row.discount_text || ''),
    validUntil: row.valid_until ? String(row.valid_until) : null,
    descriptionUz: String(row.description_uz || ''),
    descriptionRu: String(row.description_ru || ''),
    descriptionEn: String(row.description_en || ''),
    imageUrl: row.image_url ? String(row.image_url) : null,
    tourId: row.tour_id ? String(row.tour_id) : null,
    isPublished: Boolean(row.is_published),
    isDemo: Boolean(row.is_demo),
    updatedAt: String(row.updated_at),
  };
}

function mapNewsRow(row: Record<string, unknown>): NewsItem {
  return {
    id: String(row.id),
    slug: String(row.slug),
    titleUz: String(row.title_uz),
    titleRu: String(row.title_ru || ''),
    titleEn: String(row.title_en || ''),
    summaryUz: String(row.summary_uz || ''),
    summaryRu: String(row.summary_ru || ''),
    summaryEn: String(row.summary_en || ''),
    bodyUz: String(row.body_uz || ''),
    bodyRu: String(row.body_ru || ''),
    bodyEn: String(row.body_en || ''),
    category: (row.category === 'announcement' ? 'announcement' : 'news') as NewsCategory,
    imageUrl: row.image_url ? String(row.image_url) : null,
    isPublished: Boolean(row.is_published),
    isDemo: Boolean(row.is_demo),
    publishedAt: String(row.published_at || '').slice(0, 10),
    updatedAt: String(row.updated_at),
  };
}

function mapMediaRow(row: Record<string, unknown>): MediaItem {
  return {
    id: String(row.id),
    filename: String(row.filename),
    url: String(row.url),
    category: (String(row.category || 'general') as MediaCategory),
    altText: String(row.alt_text || ''),
    sizeBytes: Number(row.size_bytes || 0),
    createdAt: String(row.created_at),
  };
}

function mapBookingRow(row: Record<string, unknown>): Booking {
  const travelers = Number(row.travelers_count ?? 1);
  const adultsRaw =
    row.adults_count !== null && row.adults_count !== undefined
      ? Number(row.adults_count)
      : travelers;
  const childrenRaw =
    row.children_count !== null && row.children_count !== undefined
      ? Number(row.children_count)
      : 0;
  return {
    id: String(row.id),
    bookingCode: String(row.booking_code),
    tourId: String(row.tour_id),
    tourTitleSnapshot: String(row.tour_title_snapshot),
    countrySnapshot: row.country_snapshot ? String(row.country_snapshot) : '',
    hotelSnapshot: row.hotel_snapshot ? String(row.hotel_snapshot) : '',
    customerName: String(row.customer_name),
    phoneNumber: String(row.phone_number),
    customerEmail: row.customer_email ? String(row.customer_email) : '',
    adultsCount: Math.max(1, adultsRaw),
    childrenCount: Math.max(0, childrenRaw),
    travelersCount: Math.max(1, travelers),
    departureDate: String(row.departure_date),
    message: String(row.message),
    status: String(row.status) as BookingStatus,
    createdAt: String(row.created_at),
  };
}

function mapReviewRow(row: Record<string, unknown>): Review {
  return {
    id: String(row.id),
    bookingCode: String(row.booking_code),
    tourId: String(row.tour_id),
    authorName: String(row.author_name),
    rating: Number(row.rating),
    comment: String(row.comment),
    photoUrl: row.photo_url ? String(row.photo_url) : null,
    destinationNote: row.destination_note ? String(row.destination_note) : null,
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at),
  };
}

export function listDestinations(): Destination[] {
  const rows = db
    .prepare(`
      SELECT d.*,
        (SELECT COUNT(*) FROM tours t WHERE LOWER(t.destination) = LOWER(d.city) AND LOWER(t.country) = LOWER(d.country)) as tour_count,
        (SELECT COUNT(*) FROM tours t WHERE LOWER(t.destination) = LOWER(d.city) AND LOWER(t.country) = LOWER(d.country) AND t.verification_status = 'verified') as verified_count
      FROM destinations d
      ORDER BY d.is_popular DESC, d.country ASC, d.city ASC
    `)
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    country: String(r.country),
    city: String(r.city),
    region: String(r.region),
    descriptionUz: String(r.description_uz),
    descriptionRu: String(r.description_ru),
    descriptionEn: String(r.description_en),
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
    coverImageUrl: r.cover_image_url ? String(r.cover_image_url) : null,
    category: String(r.category),
    isPopular: Boolean(r.is_popular),
    tourCount: Number(r.tour_count ?? 0),
    verifiedCount: Number(r.verified_count ?? 0),
  }));
}

export function upsertDestination(dest: Destination): Destination {
  db.prepare(`
    INSERT INTO destinations (
      id, country, city, region, description_uz, description_ru, description_en,
      latitude, longitude, cover_image_url, category, is_popular
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      country = excluded.country,
      city = excluded.city,
      region = excluded.region,
      description_uz = excluded.description_uz,
      description_ru = excluded.description_ru,
      description_en = excluded.description_en,
      latitude = excluded.latitude,
      longitude = excluded.longitude,
      cover_image_url = excluded.cover_image_url,
      category = excluded.category,
      is_popular = excluded.is_popular
  `).run(
    dest.id,
    dest.country,
    dest.city,
    dest.region,
    dest.descriptionUz,
    dest.descriptionRu,
    dest.descriptionEn,
    dest.latitude,
    dest.longitude,
    dest.coverImageUrl,
    dest.category,
    dest.isPopular ? 1 : 0
  );
  emitDbChange({ entity: 'destinations', action: 'upsert', id: dest.id });
  return dest;
}

export function deleteDestination(id: string): boolean {
  const res = db.prepare('DELETE FROM destinations WHERE id = ?').run(id);
  if (res.changes > 0) emitDbChange({ entity: 'destinations', action: 'delete', id });
  return res.changes > 0;
}

export function listHotels(includeUnpublished = false): Hotel[] {
  const rows = db
    .prepare(
      includeUnpublished
        ? 'SELECT * FROM hotels ORDER BY is_demo ASC, stars DESC, name ASC'
        : 'SELECT * FROM hotels WHERE is_published = 1 ORDER BY is_demo ASC, stars DESC, name ASC'
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapHotelRow);
}

export function upsertHotel(hotel: Omit<Hotel, 'updatedAt'>): Hotel {
  const updatedAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO hotels (
      id, name, country, city, stars, location, description_uz, description_ru, description_en,
      photos_json, facilities_json, official_website, is_demo, is_published, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      country = excluded.country,
      city = excluded.city,
      stars = excluded.stars,
      location = excluded.location,
      description_uz = excluded.description_uz,
      description_ru = excluded.description_ru,
      description_en = excluded.description_en,
      photos_json = excluded.photos_json,
      facilities_json = excluded.facilities_json,
      official_website = excluded.official_website,
      is_demo = excluded.is_demo,
      is_published = excluded.is_published,
      updated_at = excluded.updated_at
  `).run(
    hotel.id,
    hotel.name,
    hotel.country,
    hotel.city,
    hotel.stars,
    hotel.location,
    hotel.descriptionUz,
    hotel.descriptionRu,
    hotel.descriptionEn,
    JSON.stringify(hotel.photos),
    JSON.stringify(hotel.facilities),
    hotel.officialWebsite,
    hotel.isDemo ? 1 : 0,
    hotel.isPublished ? 1 : 0,
    updatedAt
  );
  emitDbChange({ entity: 'hotels', action: 'upsert', id: hotel.id });
  const saved = db.prepare('SELECT * FROM hotels WHERE id = ?').get(hotel.id) as Record<string, unknown>;
  return mapHotelRow(saved);
}

export function deleteHotelById(id: string): boolean {
  const res = db.prepare('DELETE FROM hotels WHERE id = ?').run(id);
  if (res.changes > 0) emitDbChange({ entity: 'hotels', action: 'delete', id });
  return res.changes > 0;
}

export function listOffers(includeUnpublished = false): Offer[] {
  const rows = db
    .prepare(
      includeUnpublished
        ? 'SELECT * FROM offers ORDER BY updated_at DESC'
        : 'SELECT * FROM offers WHERE is_published = 1 ORDER BY is_demo ASC, updated_at DESC'
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapOfferRow);
}

export function upsertOffer(offer: Omit<Offer, 'updatedAt'>): Offer {
  const updatedAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO offers (
      id, title_uz, title_ru, title_en, badge, country, destination, discount_text, valid_until,
      description_uz, description_ru, description_en, image_url, tour_id, is_published, is_demo, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title_uz = excluded.title_uz,
      title_ru = excluded.title_ru,
      title_en = excluded.title_en,
      badge = excluded.badge,
      country = excluded.country,
      destination = excluded.destination,
      discount_text = excluded.discount_text,
      valid_until = excluded.valid_until,
      description_uz = excluded.description_uz,
      description_ru = excluded.description_ru,
      description_en = excluded.description_en,
      image_url = excluded.image_url,
      tour_id = excluded.tour_id,
      is_published = excluded.is_published,
      is_demo = excluded.is_demo,
      updated_at = excluded.updated_at
  `).run(
    offer.id,
    offer.titleUz,
    offer.titleRu,
    offer.titleEn,
    offer.badge,
    offer.country,
    offer.destination,
    offer.discountText,
    offer.validUntil,
    offer.descriptionUz,
    offer.descriptionRu,
    offer.descriptionEn,
    offer.imageUrl,
    offer.tourId,
    offer.isPublished ? 1 : 0,
    offer.isDemo ? 1 : 0,
    updatedAt
  );
  emitDbChange({ entity: 'offers', action: 'upsert', id: offer.id });
  const saved = db.prepare('SELECT * FROM offers WHERE id = ?').get(offer.id) as Record<string, unknown>;
  return mapOfferRow(saved);
}

export function deleteOfferById(id: string): boolean {
  const res = db.prepare('DELETE FROM offers WHERE id = ?').run(id);
  if (res.changes > 0) emitDbChange({ entity: 'offers', action: 'delete', id });
  return res.changes > 0;
}

export function listNews(includeUnpublished = false): NewsItem[] {
  const sql = includeUnpublished
    ? 'SELECT * FROM news ORDER BY published_at DESC'
    : 'SELECT * FROM news WHERE is_published = 1 ORDER BY published_at DESC';
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map(mapNewsRow);
}

export function upsertNews(item: Omit<NewsItem, 'updatedAt'>): NewsItem {
  const updatedAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO news (
      id, slug, title_uz, title_ru, title_en,
      summary_uz, summary_ru, summary_en,
      body_uz, body_ru, body_en,
      category, image_url, is_published, is_demo, published_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      title_uz = excluded.title_uz,
      title_ru = excluded.title_ru,
      title_en = excluded.title_en,
      summary_uz = excluded.summary_uz,
      summary_ru = excluded.summary_ru,
      summary_en = excluded.summary_en,
      body_uz = excluded.body_uz,
      body_ru = excluded.body_ru,
      body_en = excluded.body_en,
      category = excluded.category,
      image_url = excluded.image_url,
      is_published = excluded.is_published,
      is_demo = excluded.is_demo,
      published_at = excluded.published_at,
      updated_at = excluded.updated_at
  `).run(
    item.id,
    item.slug,
    item.titleUz,
    item.titleRu,
    item.titleEn,
    item.summaryUz,
    item.summaryRu,
    item.summaryEn,
    item.bodyUz,
    item.bodyRu,
    item.bodyEn,
    item.category,
    item.imageUrl,
    item.isPublished ? 1 : 0,
    item.isDemo ? 1 : 0,
    item.publishedAt,
    updatedAt
  );
  emitDbChange({ entity: 'news', action: 'upsert', id: item.id });
  const saved = db.prepare('SELECT * FROM news WHERE id = ?').get(item.id) as Record<string, unknown>;
  return mapNewsRow(saved);
}

export function deleteNewsById(id: string): boolean {
  const res = db.prepare('DELETE FROM news WHERE id = ?').run(id);
  if (res.changes > 0) emitDbChange({ entity: 'news', action: 'delete', id });
  return res.changes > 0;
}

export function listMediaItems(): MediaItem[] {
  const rows = db
    .prepare('SELECT * FROM media_items ORDER BY created_at DESC LIMIT 300')
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapMediaRow);
}

export function createMediaItem(input: {
  filename: string;
  url: string;
  category?: MediaCategory;
  altText?: string;
  sizeBytes?: number;
}): MediaItem {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO media_items (id, filename, url, category, alt_text, size_bytes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(url) DO UPDATE SET
      filename = excluded.filename,
      category = excluded.category,
      alt_text = excluded.alt_text,
      size_bytes = excluded.size_bytes
  `).run(
    id,
    input.filename,
    input.url,
    input.category || 'general',
    input.altText || '',
    input.sizeBytes || 0,
    createdAt
  );
  emitDbChange({ entity: 'media', action: 'upsert', id });
  const row = db.prepare('SELECT * FROM media_items WHERE url = ?').get(input.url) as Record<string, unknown>;
  return mapMediaRow(row);
}

export function deleteMediaItemById(id: string): MediaItem | null {
  const row = db.prepare('SELECT * FROM media_items WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const item = mapMediaRow(row);
  db.prepare('DELETE FROM media_items WHERE id = ?').run(id);
  emitDbChange({ entity: 'media', action: 'delete', id });
  return item;
}

export function queryTours(filters: CatalogFilters, includeUnavailable = false): PaginatedToursResponse {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (!includeUnavailable) {
    conditions.push("is_available = 1 AND publication_status != 'draft'");
  } else if (filters.availability === 'available') {
    conditions.push('is_available = 1');
  } else if (filters.availability === 'unavailable') {
    conditions.push('is_available = 0');
  }
  if (filters.country) {
    conditions.push('LOWER(country) = LOWER(?)');
    params.push(filters.country.trim());
  }
  if (filters.destination) {
    conditions.push('LOWER(destination) = LOWER(?)');
    params.push(filters.destination.trim());
  }
  if (filters.stars) {
    conditions.push('hotel_stars = ?');
    params.push(filters.stars);
  }
  if (filters.duration) {
    conditions.push('duration_nights = ?');
    params.push(filters.duration);
  }
  if (filters.mealPlan) {
    conditions.push('meal_plan = ?');
    params.push(filters.mealPlan);
  }
  if (filters.verificationStatus) {
    conditions.push('verification_status = ?');
    params.push(filters.verificationStatus);
  }
  if (filters.featured) {
    conditions.push('is_featured = 1');
  }
  if (filters.specialOffer) {
    conditions.push('is_special_offer = 1');
  }
  if (typeof filters.minPrice === 'number') {
    conditions.push("price IS NOT NULL AND verification_status = 'verified' AND price >= ?");
    params.push(filters.minPrice);
  }
  if (typeof filters.maxPrice === 'number') {
    conditions.push("price IS NOT NULL AND verification_status = 'verified' AND price <= ?");
    params.push(filters.maxPrice);
  }
  if (filters.departureDate) {
    conditions.push('(departure_date = ? OR available_dates_json LIKE ?)');
    params.push(filters.departureDate, `%${filters.departureDate}%`);
  }
  if (filters.q && filters.q.trim()) {
    const like = `%${filters.q.trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(id) LIKE ? OR LOWER(title) LIKE ? OR LOWER(country) LIKE ? OR LOWER(destination) LIKE ? OR LOWER(hotel_name) LIKE ? OR LOWER(hotel_location) LIKE ?)'
    );
    params.push(like, like, like, like, like, like);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = Math.max(1, Number(filters.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(filters.limit ?? 12)));
  const offset = (page - 1) * limit;

  let orderClause = `CASE WHEN verification_status = 'verified' THEN 0 ELSE 1 END ASC, is_featured DESC, id ASC`;
  if (filters.sort === 'price_asc') {
    orderClause = `CASE WHEN verification_status = 'verified' AND price IS NOT NULL THEN 0 ELSE 1 END ASC, price ASC, id ASC`;
  } else if (filters.sort === 'price_desc') {
    orderClause = `CASE WHEN verification_status = 'verified' AND price IS NOT NULL THEN 0 ELSE 1 END ASC, price DESC, id ASC`;
  } else if (filters.sort === 'newest') {
    orderClause = `updated_at DESC, id ASC`;
  } else if (filters.sort === 'stars_desc') {
    orderClause = `hotel_stars DESC, is_featured DESC, id ASC`;
  }

  const totalRow = db
    .prepare(`SELECT COUNT(*) as cnt FROM tours ${whereClause}`)
    .get(...params) as { cnt: number };

  const verifiedRow = db
    .prepare(`SELECT COUNT(*) as cnt FROM tours WHERE verification_status = 'verified'`)
    .get() as { cnt: number };

  const rows = db
    .prepare(`SELECT * FROM tours ${whereClause} ORDER BY ${orderClause} LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as Array<Record<string, unknown>>;

  const total = Number(totalRow.cnt ?? 0);
  return {
    items: rows.map(mapTourRow),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    verifiedTotal: Number(verifiedRow.cnt ?? 0),
  };
}

export function getTourByIdOrSlug(idOrSlug: string): Tour | null {
  const cleaned = idOrSlug.trim();
  const row = db
    .prepare('SELECT * FROM tours WHERE LOWER(id) = LOWER(?) OR LOWER(slug) = LOWER(?) LIMIT 1')
    .get(cleaned, cleaned) as Record<string, unknown> | undefined;
  if (row) return mapTourRow(row);

  const idPrefixMatch = /^(imp-\d+)/i.exec(cleaned);
  if (idPrefixMatch) {
    const byPrefix = db
      .prepare('SELECT * FROM tours WHERE LOWER(id) = LOWER(?) LIMIT 1')
      .get(idPrefixMatch[1]) as Record<string, unknown> | undefined;
    if (byPrefix) return mapTourRow(byPrefix);
  }
  return null;
}

export function listAllTourSlugs(): Array<{ id: string; slug: string; updatedAt: string }> {
  const rows = db
    .prepare("SELECT id, slug, updated_at FROM tours WHERE is_available = 1 AND publication_status != 'draft' ORDER BY id ASC")
    .all() as Array<{ id: string; slug: string; updated_at: string }>;
  return rows.map((r) => ({ id: r.id, slug: r.slug, updatedAt: r.updated_at }));
}

export function listPublishedToursSelector(): Tour[] {
  const rows = db
    .prepare(
      "SELECT * FROM tours WHERE is_available = 1 AND publication_status != 'draft' ORDER BY country ASC, destination ASC, hotel_name ASC LIMIT 600"
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapTourRow);
}

export function upsertTour(tourData: Omit<Tour, 'slug' | 'updatedAt'>): Tour {
  const slug = slugifyTour(tourData.id, tourData.destination, tourData.hotelName);
  const updatedAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO tours (
      id, slug, title, country, destination, hotel_name, hotel_stars, hotel_photos_json, hotel_gallery_json,
      tour_photos_json, hotel_location, latitude, longitude, official_website, duration_nights,
      departure_city, departure_date, return_date, available_dates_json, available_places, price,
      price_usd, price_uzs, price_per_person, price_for_two, price_valid_until, last_verified_at, supplier_info,
      currency, price_status, meal_plan, flight_info, transfer_info, insurance_info,
      facilities_json, included_services_json, excluded_services_json,
      description_uz, description_ru, description_en,
      verification_status, publication_status, is_available, is_featured, is_special_offer,
      special_offer_note, source_note, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      title = excluded.title,
      country = excluded.country,
      destination = excluded.destination,
      hotel_name = excluded.hotel_name,
      hotel_stars = excluded.hotel_stars,
      hotel_photos_json = excluded.hotel_photos_json,
      hotel_gallery_json = excluded.hotel_gallery_json,
      tour_photos_json = excluded.tour_photos_json,
      hotel_location = excluded.hotel_location,
      latitude = excluded.latitude,
      longitude = excluded.longitude,
      official_website = excluded.official_website,
      duration_nights = excluded.duration_nights,
      departure_city = excluded.departure_city,
      departure_date = excluded.departure_date,
      return_date = excluded.return_date,
      available_dates_json = excluded.available_dates_json,
      available_places = excluded.available_places,
      price = excluded.price,
      price_usd = excluded.price_usd,
      price_uzs = excluded.price_uzs,
      price_per_person = excluded.price_per_person,
      price_for_two = excluded.price_for_two,
      price_valid_until = excluded.price_valid_until,
      last_verified_at = excluded.last_verified_at,
      supplier_info = excluded.supplier_info,
      currency = excluded.currency,
      price_status = excluded.price_status,
      meal_plan = excluded.meal_plan,
      flight_info = excluded.flight_info,
      transfer_info = excluded.transfer_info,
      insurance_info = excluded.insurance_info,
      facilities_json = excluded.facilities_json,
      included_services_json = excluded.included_services_json,
      excluded_services_json = excluded.excluded_services_json,
      description_uz = excluded.description_uz,
      description_ru = excluded.description_ru,
      description_en = excluded.description_en,
      verification_status = excluded.verification_status,
      publication_status = excluded.publication_status,
      is_available = excluded.is_available,
      is_featured = excluded.is_featured,
      is_special_offer = excluded.is_special_offer,
      special_offer_note = excluded.special_offer_note,
      source_note = excluded.source_note,
      updated_at = excluded.updated_at
  `).run(
    tourData.id,
    slug,
    tourData.title || `${tourData.hotelName} — ${tourData.destination}`,
    tourData.country,
    tourData.destination,
    tourData.hotelName,
    tourData.hotelStars,
    JSON.stringify(tourData.hotelPhotos),
    JSON.stringify(tourData.hotelGallery),
    JSON.stringify(tourData.tourPhotos || []),
    tourData.hotelLocation,
    tourData.latitude,
    tourData.longitude,
    tourData.officialWebsite,
    tourData.durationNights,
    tourData.departureCity,
    tourData.departureDate,
    tourData.returnDate,
    JSON.stringify(tourData.availableDates),
    tourData.availablePlaces,
    tourData.price,
    tourData.priceUsd ?? null,
    tourData.priceUzs ?? null,
    tourData.pricePerPerson,
    tourData.priceForTwo,
    tourData.priceValidUntil,
    tourData.lastVerifiedAt,
    tourData.supplierInfo,
    tourData.currency,
    tourData.priceStatus,
    tourData.mealPlan,
    tourData.flightInfo,
    tourData.transferInfo,
    tourData.insuranceInfo ?? null,
    JSON.stringify(tourData.facilities),
    JSON.stringify(tourData.includedServices),
    JSON.stringify(tourData.excludedServices),
    tourData.descriptionUz,
    tourData.descriptionRu,
    tourData.descriptionEn,
    tourData.verificationStatus,
    tourData.publicationStatus || 'published',
    tourData.isAvailable ? 1 : 0,
    tourData.isFeatured ? 1 : 0,
    tourData.isSpecialOffer ? 1 : 0,
    tourData.specialOfferNote,
    tourData.sourceNote,
    updatedAt
  );

  emitDbChange({ entity: 'tours', action: 'upsert', id: tourData.id });
  return getTourByIdOrSlug(tourData.id)!;
}

export class TourDeleteConflictError extends Error {
  constructor(message = 'Cannot delete this tour because it has linked customer bookings. Mark it unavailable or draft instead.') {
    super(message);
    this.name = 'TourDeleteConflictError';
  }
}

export function deleteTourById(id: string): boolean {
  const cleanId = id.trim();
  const linked = db
    .prepare('SELECT COUNT(*) as cnt FROM bookings WHERE tour_id = ?')
    .get(cleanId) as { cnt: number };
  if (Number(linked?.cnt || 0) > 0) {
    throw new TourDeleteConflictError();
  }
  const res = db.prepare('DELETE FROM tours WHERE id = ?').run(cleanId);
  if (res.changes > 0) emitDbChange({ entity: 'tours', action: 'delete', id: cleanId });
  return res.changes > 0;
}

export function createBookingRecord(input: {
  tourId: string;
  tourTitleSnapshot: string;
  countrySnapshot: string;
  hotelSnapshot: string;
  customerName: string;
  phoneNumber: string;
  customerEmail?: string;
  adultsCount: number;
  childrenCount: number;
  travelersCount: number;
  departureDate: string;
  message: string;
}): Booking {
  const id = crypto.randomUUID();
  const {
    bookingCode,
    confirmationToken,
    confirmationTokenHash,
    confirmationTokenExpiresAt,
  } = generateBookingCredentials();
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO bookings (
      id, booking_code, confirmation_token_hash, confirmation_token_expires_at, tour_id, tour_title_snapshot, country_snapshot, hotel_snapshot,
      customer_name, phone_number, customer_email, adults_count, children_count, travelers_count,
      departure_date, message, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
  `).run(
    id,
    bookingCode,
    confirmationTokenHash,
    confirmationTokenExpiresAt,
    input.tourId,
    input.tourTitleSnapshot,
    input.countrySnapshot,
    input.hotelSnapshot,
    input.customerName,
    input.phoneNumber,
    input.customerEmail || '',
    input.adultsCount,
    input.childrenCount,
    input.travelersCount,
    input.departureDate,
    input.message,
    createdAt
  );

  emitDbChange({ entity: 'bookings', action: 'upsert', id: bookingCode });

  return {
    id,
    bookingCode,
    confirmationToken,
    tourId: input.tourId,
    tourTitleSnapshot: input.tourTitleSnapshot,
    countrySnapshot: input.countrySnapshot,
    hotelSnapshot: input.hotelSnapshot,
    customerName: input.customerName,
    customerNameMasked: maskPersonName(input.customerName),
    phoneNumber: input.phoneNumber,
    customerEmail: input.customerEmail || '',
    adultsCount: input.adultsCount,
    childrenCount: input.childrenCount,
    travelersCount: input.travelersCount,
    departureDate: input.departureDate,
    message: input.message,
    status: 'new',
    createdAt,
  };
}

export function listBookings(): Booking[] {
  const rows = db
    .prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 500')
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapBookingRow);
}

export function queryAdminBookings(filters: { q?: string; status?: BookingStatus | '' } = {}): Booking[] {
  const conditions: string[] = [];
  const params: Array<string> = [];

  if (filters.status) {
    conditions.push('status = ?');
    params.push(filters.status);
  }
  if (filters.q && filters.q.trim()) {
    const like = `%${filters.q.trim().toLowerCase()}%`;
    conditions.push(
      `(LOWER(booking_code) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(phone_number) LIKE ?
        OR LOWER(customer_email) LIKE ? OR LOWER(tour_title_snapshot) LIKE ? OR LOWER(country_snapshot) LIKE ? OR LOWER(hotel_snapshot) LIKE ?)`
    );
    params.push(like, like, like, like, like, like, like);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM bookings ${whereClause} ORDER BY created_at DESC LIMIT 500`)
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map(mapBookingRow);
}

export function updateBookingStatus(id: string, status: BookingStatus): boolean {
  const res = db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
  if (res.changes > 0) emitDbChange({ entity: 'bookings', action: 'status', id });
  return res.changes > 0;
}

export function findBookingByCode(bookingCode: string): Booking | null {
  const row = db
    .prepare('SELECT * FROM bookings WHERE UPPER(booking_code) = UPPER(?) LIMIT 1')
    .get(bookingCode.trim()) as Record<string, unknown> | undefined;
  return row ? mapBookingRow(row) : null;
}

export function findPublicBookingConfirmation(
  bookingCode: string,
  token: string
):
  | { ok: true; booking: PublicBookingConfirmation }
  | { ok: false; status: 403 | 404; error: string } {
  const row = db
    .prepare(
      'SELECT booking_code, confirmation_token_hash, confirmation_token_expires_at, tour_id, tour_title_snapshot, country_snapshot, hotel_snapshot, customer_name, adults_count, children_count, travelers_count, departure_date, status, created_at FROM bookings WHERE UPPER(booking_code) = UPPER(?) LIMIT 1'
    )
    .get(bookingCode.trim()) as Record<string, unknown> | undefined;

  if (!row) {
    return { ok: false, status: 404, error: 'Booking confirmation not found' };
  }

  const storedHash =
    typeof row.confirmation_token_hash === 'string' ? row.confirmation_token_hash : '';
  if (!token || !verifyConfirmationTokenHash(token, storedHash)) {
    return { ok: false, status: 403, error: 'Invalid or missing booking confirmation token' };
  }

  const expiresAt =
    typeof row.confirmation_token_expires_at === 'string'
      ? row.confirmation_token_expires_at
      : null;
  const createdAt = typeof row.created_at === 'string' ? row.created_at : null;
  if (isConfirmationTokenExpired(expiresAt, createdAt)) {
    return {
      ok: false,
      status: 403,
      error: 'Booking confirmation token has expired. Contact IMPERIYA TRAVEL.UZ concierge for verification.',
    };
  }

  return {
    ok: true,
    booking: {
      bookingCode: String(row.booking_code),
      tourId: String(row.tour_id),
      tourTitleSnapshot: String(row.tour_title_snapshot || ''),
      countrySnapshot: String(row.country_snapshot || ''),
      hotelSnapshot: String(row.hotel_snapshot || ''),
      customerNameMasked: maskPersonName(String(row.customer_name || '')),
      adultsCount: Math.max(1, Number(row.adults_count || 1)),
      childrenCount: Math.max(0, Number(row.children_count || 0)),
      travelersCount: Math.max(1, Number(row.travelers_count || 1)),
      departureDate: String(row.departure_date || ''),
      status: String(row.status || 'new') as BookingStatus,
      createdAt: String(row.created_at || ''),
    },
  };
}

export function listReviews(onlyApproved = true): Review[] {
  const query = onlyApproved
    ? 'SELECT * FROM reviews WHERE is_approved = 1 ORDER BY created_at DESC LIMIT 100'
    : 'SELECT * FROM reviews ORDER BY created_at DESC LIMIT 100';
  const rows = db.prepare(query).all() as Array<Record<string, unknown>>;
  return rows.map(mapReviewRow);
}

export function createReviewRecord(input: {
  bookingCode: string;
  tourId: string;
  authorName: string;
  rating: number;
  comment: string;
  photoUrl?: string | null;
  destinationNote?: string | null;
  isApproved?: boolean;
}): Review {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const approvedFlag = input.isApproved ? 1 : 0;
  db.prepare(`
    INSERT INTO reviews (
      id, booking_code, tour_id, author_name, rating, comment, photo_url, destination_note, is_approved, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.bookingCode,
    input.tourId,
    input.authorName,
    input.rating,
    input.comment,
    input.photoUrl ?? null,
    input.destinationNote ?? null,
    approvedFlag,
    createdAt
  );

  emitDbChange({ entity: 'reviews', action: 'upsert', id });

  return {
    id,
    bookingCode: input.bookingCode,
    tourId: input.tourId,
    authorName: input.authorName,
    rating: input.rating,
    comment: input.comment,
    photoUrl: input.photoUrl ?? null,
    destinationNote: input.destinationNote ?? null,
    isApproved: Boolean(approvedFlag),
    createdAt,
  };
}

export function updateReviewRecord(
  id: string,
  input: {
    bookingCode: string;
    tourId: string;
    authorName: string;
    rating: number;
    comment: string;
    photoUrl: string | null;
    destinationNote: string | null;
    isApproved: boolean;
  }
): Review | null {
  const res = db
    .prepare(
      `UPDATE reviews
       SET booking_code = ?, tour_id = ?, author_name = ?, rating = ?, comment = ?,
           photo_url = ?, destination_note = ?, is_approved = ?
       WHERE id = ?`
    )
    .run(
      input.bookingCode,
      input.tourId,
      input.authorName,
      input.rating,
      input.comment,
      input.photoUrl,
      input.destinationNote,
      input.isApproved ? 1 : 0,
      id
    );
  if (res.changes === 0) return null;
  emitDbChange({ entity: 'reviews', action: 'upsert', id });
  const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapReviewRow(row) : null;
}

export function setReviewApproval(id: string, isApproved: boolean): boolean {
  const res = db.prepare('UPDATE reviews SET is_approved = ? WHERE id = ?').run(isApproved ? 1 : 0, id);
  if (res.changes > 0) emitDbChange({ entity: 'reviews', action: 'status', id });
  return res.changes > 0;
}

export function deleteReviewById(id: string): boolean {
  const res = db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
  if (res.changes > 0) emitDbChange({ entity: 'reviews', action: 'delete', id });
  return res.changes > 0;
}

export function getSiteSettings(): SiteSettings {
  const row = db
    .prepare('SELECT payload_json, updated_at FROM site_settings WHERE id = 1')
    .get() as { payload_json: string; updated_at: string } | undefined;

  if (!row) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const parsed = JSON.parse(row.payload_json) as Partial<SiteSettings>;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...parsed,
      updatedAt: row.updated_at,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export function saveSiteSettings(settings: SiteSettings): SiteSettings {
  const updatedAt = new Date().toISOString();
  const payload: SiteSettings = {
    ...settings,
    updatedAt,
  };
  db.prepare(
    `INSERT INTO site_settings (id, payload_json, updated_at)
     VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at`
  ).run(JSON.stringify(payload), updatedAt);

  emitDbChange({ entity: 'settings', action: 'upsert', id: 'default' });
  return payload;
}

export function getAdminStats(): AdminStats {
  const toursStats = db
    .prepare(`
      SELECT COUNT(*) as total,
             SUM(CASE WHEN verification_status = 'verified' THEN 1 ELSE 0 END) as verified,
             SUM(CASE WHEN is_available = 1 AND publication_status != 'draft' THEN 1 ELSE 0 END) as available
      FROM tours
    `)
    .get() as { total: number; verified: number | null; available: number | null };

  const destCount = (db.prepare('SELECT COUNT(*) as cnt FROM destinations').get() as { cnt: number }).cnt;
  const hotelCount = (db.prepare('SELECT COUNT(*) as cnt FROM hotels').get() as { cnt: number }).cnt;
  const offersCount = (db.prepare('SELECT COUNT(*) as cnt FROM offers WHERE is_published = 1').get() as { cnt: number }).cnt;
  const newsCount = (db.prepare('SELECT COUNT(*) as cnt FROM news').get() as { cnt: number }).cnt;
  const mediaCount = (db.prepare('SELECT COUNT(*) as cnt FROM media_items').get() as { cnt: number }).cnt;

  const bookingStats = db
    .prepare(`
      SELECT COUNT(*) as total,
             SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_cnt
      FROM bookings
    `)
    .get() as { total: number; new_cnt: number | null };

  const reviewStats = db
    .prepare(`
      SELECT SUM(CASE WHEN is_approved = 1 THEN 1 ELSE 0 END) as approved,
             SUM(CASE WHEN is_approved = 0 THEN 1 ELSE 0 END) as pending
      FROM reviews
    `)
    .get() as { approved: number | null; pending: number | null };

  const totalTours = Number(toursStats.total ?? 0);
  const availableTours = Number(toursStats.available ?? 0);

  return {
    totalTours,
    verifiedTours: Number(toursStats.verified ?? 0),
    availableTours,
    unavailableTours: Math.max(0, totalTours - availableTours),
    totalDestinations: Number(destCount ?? 0),
    totalHotels: Number(hotelCount ?? 0),
    publishedOffers: Number(offersCount ?? 0),
    newsCount: Number(newsCount ?? 0),
    mediaCount: Number(mediaCount ?? 0),
    totalBookings: Number(bookingStats.total ?? 0),
    newBookings: Number(bookingStats.new_cnt ?? 0),
    approvedReviews: Number(reviewStats.approved ?? 0),
    pendingReviews: Number(reviewStats.pending ?? 0),
  };
}
