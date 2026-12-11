import type {
  Booking,
  BookingStatus,
  Destination,
  Hotel,
  MediaCategory,
  MediaItem,
  NewsCategory,
  NewsItem,
  Offer,
  PublicationStatus,
  Review,
  SiteSettings,
  Tour,
} from './types.ts';
import {
  DEFAULT_SITE_SETTINGS,
  normalizeHotelGallery,
  normalizeSiteSettings,
  slugifyTour,
} from './validation.ts';

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  return [];
}

export function mapSupabaseTourRow(row: Record<string, unknown>): Tour {
  const gallery = normalizeHotelGallery(row.hotel_gallery, row.hotel_photos);
  const verificationStatus = row.verification_status === 'verified' ? 'verified' : 'unverified';
  const publicationStatus: PublicationStatus =
    row.publication_status === 'draft' ? 'draft' : 'published';
  const rawPrice = row.price !== null && row.price !== undefined ? Number(row.price) : null;
  const rawPricePerPerson =
    row.price_per_person !== null && row.price_per_person !== undefined
      ? Number(row.price_per_person)
      : null;
  const rawPriceForTwo =
    row.price_for_two !== null && row.price_for_two !== undefined ? Number(row.price_for_two) : null;
  const rawPriceUsd =
    row.price_usd !== null && row.price_usd !== undefined ? Number(row.price_usd) : null;
  const rawPriceUzs =
    row.price_uzs !== null && row.price_uzs !== undefined ? Number(row.price_uzs) : null;

  const isVerified = verificationStatus === 'verified' && row.price_status === 'verified';
  const id = String(row.id);
  const destination = String(row.destination || '');
  const hotelName = String(row.hotel_name || '');

  return {
    id,
    slug: String(row.slug || slugifyTour(id, destination, hotelName)),
    title: typeof row.title === 'string' && row.title.trim() ? row.title : `${destination} — ${hotelName}`,
    country: String(row.country || ''),
    destination,
    hotelName,
    hotelStars: Number(row.hotel_stars || 5),
    hotelPhotos: gallery.hotelPhotos,
    hotelGallery: gallery.hotelGallery,
    tourPhotos: asStringArray(row.tour_photos),
    hotelLocation: String(row.hotel_location || ''),
    latitude: Number(row.latitude || 0),
    longitude: Number(row.longitude || 0),
    officialWebsite: String(row.official_website || ''),
    durationNights: Number(row.duration_nights || 7),
    departureCity: String(row.departure_city || 'Toshkent (TAS)'),
    departureDate: row.departure_date ? String(row.departure_date) : null,
    returnDate: row.return_date ? String(row.return_date) : null,
    availableDates: asStringArray(row.available_dates),
    availablePlaces:
      row.available_places !== null && row.available_places !== undefined
        ? Number(row.available_places)
        : null,
    price: isVerified ? rawPrice : null,
    priceUsd: isVerified ? rawPriceUsd : null,
    priceUzs: isVerified ? rawPriceUzs : null,
    pricePerPerson: isVerified ? rawPricePerPerson : null,
    priceForTwo: isVerified ? rawPriceForTwo : null,
    priceValidUntil: row.price_valid_until ? String(row.price_valid_until) : null,
    lastVerifiedAt: row.last_verified_at ? String(row.last_verified_at) : null,
    supplierInfo: row.supplier_info ? String(row.supplier_info) : null,
    currency: (row.currency as Tour['currency']) || 'USD',
    priceStatus: isVerified ? 'verified' : 'on_request',
    mealPlan: (row.meal_plan as Tour['mealPlan']) || 'BB',
    flightInfo: row.flight_info ? String(row.flight_info) : null,
    transferInfo: row.transfer_info ? String(row.transfer_info) : null,
    insuranceInfo: row.insurance_info ? String(row.insurance_info) : null,
    facilities: asStringArray(row.facilities),
    includedServices: asStringArray(row.included_services),
    excludedServices: asStringArray(row.excluded_services),
    descriptionUz: String(row.description_uz || ''),
    descriptionRu: String(row.description_ru || ''),
    descriptionEn: String(row.description_en || ''),
    verificationStatus,
    publicationStatus,
    isDemo: verificationStatus !== 'verified',
    isAvailable: Boolean(row.is_available),
    isFeatured: Boolean(row.is_featured),
    isSpecialOffer: Boolean(row.is_special_offer),
    specialOfferNote: row.special_offer_note ? String(row.special_offer_note) : null,
    sourceNote: String(row.source_note || ''),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export function mapTourToSupabaseRow(
  tour: Omit<Tour, 'slug' | 'updatedAt'> & { slug?: string; updatedAt?: string }
): Record<string, unknown> {
  return {
    id: tour.id,
    slug: tour.slug || slugifyTour(tour.id, tour.destination, tour.hotelName),
    title: tour.title || `${tour.destination} — ${tour.hotelName}`,
    country: tour.country,
    destination: tour.destination,
    hotel_name: tour.hotelName,
    hotel_stars: tour.hotelStars,
    hotel_photos: tour.hotelPhotos,
    hotel_gallery: tour.hotelGallery,
    tour_photos: tour.tourPhotos || [],
    hotel_location: tour.hotelLocation,
    latitude: tour.latitude,
    longitude: tour.longitude,
    official_website: tour.officialWebsite,
    duration_nights: tour.durationNights,
    departure_city: tour.departureCity,
    departure_date: tour.departureDate || null,
    return_date: tour.returnDate || null,
    available_dates: tour.availableDates,
    available_places: tour.availablePlaces ?? null,
    price: tour.price ?? null,
    price_usd: tour.priceUsd ?? null,
    price_uzs: tour.priceUzs ?? null,
    price_per_person: tour.pricePerPerson ?? null,
    price_for_two: tour.priceForTwo ?? null,
    price_valid_until: tour.priceValidUntil || null,
    last_verified_at: tour.lastVerifiedAt || null,
    supplier_info: tour.supplierInfo || null,
    currency: tour.currency,
    price_status: tour.priceStatus,
    meal_plan: tour.mealPlan,
    flight_info: tour.flightInfo || null,
    transfer_info: tour.transferInfo || null,
    insurance_info: tour.insuranceInfo || null,
    facilities: tour.facilities,
    included_services: tour.includedServices,
    excluded_services: tour.excludedServices,
    description_uz: tour.descriptionUz,
    description_ru: tour.descriptionRu,
    description_en: tour.descriptionEn,
    verification_status: tour.verificationStatus,
    publication_status: tour.publicationStatus || 'published',
    is_available: tour.isAvailable,
    is_featured: tour.isFeatured,
    is_special_offer: tour.isSpecialOffer,
    special_offer_note: tour.specialOfferNote || null,
    source_note: tour.sourceNote,
    updated_at: new Date().toISOString(),
  };
}

export function mapSupabaseHotelRow(row: Record<string, unknown>): Hotel {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    country: String(row.country || ''),
    city: String(row.city || ''),
    stars: Number(row.stars || 5),
    location: String(row.location || ''),
    descriptionUz: String(row.description_uz || ''),
    descriptionRu: String(row.description_ru || ''),
    descriptionEn: String(row.description_en || ''),
    photos: asStringArray(row.photos),
    facilities: asStringArray(row.facilities),
    officialWebsite: String(row.official_website || ''),
    isDemo: Boolean(row.is_demo ?? true),
    isPublished: Boolean(row.is_published ?? true),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export function mapHotelToSupabaseRow(
  hotel: Omit<Hotel, 'updatedAt'>
): Record<string, unknown> {
  return {
    id: hotel.id,
    name: hotel.name,
    country: hotel.country,
    city: hotel.city,
    stars: hotel.stars,
    location: hotel.location,
    description_uz: hotel.descriptionUz,
    description_ru: hotel.descriptionRu,
    description_en: hotel.descriptionEn,
    photos: hotel.photos,
    facilities: hotel.facilities,
    official_website: hotel.officialWebsite,
    is_demo: hotel.isDemo,
    is_published: hotel.isPublished,
    updated_at: new Date().toISOString(),
  };
}

export function mapSupabaseOfferRow(row: Record<string, unknown>): Offer {
  return {
    id: String(row.id),
    titleUz: String(row.title_uz || ''),
    titleRu: String(row.title_ru || ''),
    titleEn: String(row.title_en || ''),
    badge: String(row.badge || 'DEMO'),
    country: String(row.country || ''),
    destination: String(row.destination || ''),
    discountText: String(row.discount_text || ''),
    validUntil: row.valid_until ? String(row.valid_until) : null,
    descriptionUz: String(row.description_uz || ''),
    descriptionRu: String(row.description_ru || ''),
    descriptionEn: String(row.description_en || ''),
    imageUrl: row.image_url ? String(row.image_url) : null,
    tourId: row.tour_id ? String(row.tour_id) : null,
    isPublished: Boolean(row.is_published ?? true),
    isDemo: Boolean(row.is_demo ?? true),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export function mapOfferToSupabaseRow(
  offer: Omit<Offer, 'updatedAt'>
): Record<string, unknown> {
  return {
    id: offer.id,
    title_uz: offer.titleUz,
    title_ru: offer.titleRu,
    title_en: offer.titleEn,
    badge: offer.badge,
    country: offer.country,
    destination: offer.destination,
    discount_text: offer.discountText,
    valid_until: offer.validUntil || null,
    description_uz: offer.descriptionUz,
    description_ru: offer.descriptionRu,
    description_en: offer.descriptionEn,
    image_url: offer.imageUrl || null,
    tour_id: offer.tourId || null,
    is_published: offer.isPublished,
    is_demo: offer.isDemo,
    updated_at: new Date().toISOString(),
  };
}

export function mapSupabaseNewsRow(row: Record<string, unknown>): NewsItem {
  return {
    id: String(row.id),
    slug: String(row.slug || row.id),
    titleUz: String(row.title_uz || ''),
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
    isPublished: Boolean(row.is_published ?? true),
    isDemo: Boolean(row.is_demo ?? true),
    publishedAt: String(row.published_at || row.created_at || new Date().toISOString()).slice(0, 10),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export function mapNewsToSupabaseRow(
  news: Omit<NewsItem, 'updatedAt'>
): Record<string, unknown> {
  return {
    id: news.id,
    slug: news.slug,
    title_uz: news.titleUz,
    title_ru: news.titleRu,
    title_en: news.titleEn,
    summary_uz: news.summaryUz,
    summary_ru: news.summaryRu,
    summary_en: news.summaryEn,
    body_uz: news.bodyUz,
    body_ru: news.bodyRu,
    body_en: news.bodyEn,
    category: news.category,
    image_url: news.imageUrl || null,
    is_published: news.isPublished,
    is_demo: news.isDemo,
    published_at: news.publishedAt,
    updated_at: new Date().toISOString(),
  };
}

export function mapSupabaseDestinationRow(row: Record<string, unknown>): Destination {
  return {
    id: String(row.id),
    country: String(row.country || ''),
    city: String(row.city || ''),
    region: String(row.region || 'Global'),
    descriptionUz: String(row.description_uz || ''),
    descriptionRu: String(row.description_ru || ''),
    descriptionEn: String(row.description_en || ''),
    latitude: Number(row.latitude || 0),
    longitude: Number(row.longitude || 0),
    coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : null,
    category: String(row.category || 'Luxury Travel'),
    isPopular: Boolean(row.is_popular),
  };
}

export function mapDestinationToSupabaseRow(dest: Destination): Record<string, unknown> {
  return {
    id: dest.id,
    country: dest.country,
    city: dest.city,
    region: dest.region,
    description_uz: dest.descriptionUz,
    description_ru: dest.descriptionRu,
    description_en: dest.descriptionEn,
    latitude: dest.latitude,
    longitude: dest.longitude,
    cover_image_url: dest.coverImageUrl || null,
    category: dest.category,
    is_popular: dest.isPopular,
    updated_at: new Date().toISOString(),
  };
}

export function mapSupabaseBookingRow(row: Record<string, unknown>): Booking {
  return {
    id: String(row.id),
    bookingCode: String(row.booking_code),
    tourId: String(row.tour_id),
    tourTitleSnapshot: String(row.tour_title_snapshot || ''),
    countrySnapshot: String(row.country_snapshot || ''),
    hotelSnapshot: String(row.hotel_snapshot || ''),
    customerName: String(row.customer_name || ''),
    phoneNumber: String(row.phone_number || ''),
    customerEmail: typeof row.customer_email === 'string' ? row.customer_email : '',
    adultsCount: Number(row.adults_count || 1),
    childrenCount: Number(row.children_count || 0),
    travelersCount: Number(row.travelers_count || 1),
    departureDate: String(row.departure_date || ''),
    message: String(row.message || ''),
    status: (row.status as BookingStatus) || 'new',
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export function mapSupabaseReviewRow(row: Record<string, unknown>): Review {
  return {
    id: String(row.id),
    bookingCode: String(row.booking_code || ''),
    tourId: String(row.tour_id || ''),
    authorName: String(row.author_name || ''),
    rating: Number(row.rating || 5),
    comment: String(row.comment || ''),
    photoUrl: row.photo_url ? String(row.photo_url) : null,
    destinationNote: row.destination_note ? String(row.destination_note) : null,
    isApproved: Boolean(row.is_approved),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export function mapSupabaseMediaRow(row: Record<string, unknown>): MediaItem {
  return {
    id: String(row.id),
    filename: String(row.filename || ''),
    url: String(row.url || ''),
    storagePath: typeof row.storage_path === 'string' && row.storage_path ? row.storage_path : undefined,
    bucket: typeof row.bucket === 'string' && row.bucket ? row.bucket : undefined,
    category: (String(row.category || 'general') as MediaCategory),
    altText: String(row.alt_text || ''),
    sizeBytes: Number(row.size_bytes || 0),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export function mapSupabaseSettingsRow(row: Record<string, unknown> | null): SiteSettings {
  if (!row) return normalizeSiteSettings(DEFAULT_SITE_SETTINGS);
  const payload =
    row.payload && typeof row.payload === 'object'
      ? (row.payload as Partial<SiteSettings>)
      : (row as Partial<SiteSettings>);
  return normalizeSiteSettings({
    ...payload,
    updatedAt: String(row.updated_at || payload.updatedAt || DEFAULT_SITE_SETTINGS.updatedAt),
  });
}
