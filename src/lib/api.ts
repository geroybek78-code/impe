import {
  findSeedTourByIdOrSlug,
  getCachedSeedTours,
  getSeedDestinationsWithCounts,
  getSeedHotels,
  getSeedNews,
  getSeedOffers,
  querySeedTours,
} from '../shared/catalog.ts';
import { getSupabaseBrowserClient } from '../integrations/supabase/client.ts';
import type {
  AdminStats,
  Booking,
  BookingStatus,
  CatalogFilters,
  Destination,
  Hotel,
  MediaCategory,
  MediaItem,
  NewsItem,
  Offer,
  PaginatedToursResponse,
  PublicBookingConfirmation,
  Review,
  SiteSettings,
  Tour,
} from '../shared/types.ts';
import {
  asArray,
  DEFAULT_SITE_SETTINGS,
  normalizePaginatedToursResponse,
  normalizeSiteSettings,
} from '../shared/validation.ts';

function isHtmlResponse(res: Response): boolean {
  const contentType = res.headers.get('content-type') || '';
  return contentType.includes('text/html');
}

async function parseJson<T>(res: Response): Promise<T> {
  if (isHtmlResponse(res)) {
    throw new Error("Server API javobi noto'g'ri formatda. Iltimos, Vercel/server sozlamalarini tekshiring.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data as { error?: string; errors?: Record<string, string> };
    const message = err.error || `Request failed (${res.status})`;
    const error = new Error(message) as Error & { fieldErrors?: Record<string, string> };
    error.fieldErrors = err.errors;
    throw error;
  }
  return data as T;
}

export function isStaticPreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const staticEnv =
    (import.meta as unknown as { env?: { VITE_STATIC_MODE?: string } }).env?.VITE_STATIC_MODE ===
    'true';
  if (staticEnv) return true;
  const host = window.location.hostname.toLowerCase();
  return host.endsWith('.github.io') || host === 'github.io';
}

/**
 * Real-time Live Website Synchronization subscription.
 * Uses SSE `/api/events` locally (Node/Express) AND Supabase Realtime Postgres changes when configured.
 */
export function subscribeLiveSync(onChange: (entity: string) => void): () => void {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingEntity = 'all';
  const triggerDebounced = (entity: string) => {
    pendingEntity = entity || 'all';
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      onChange(pendingEntity);
    }, 500);
  };

  let eventSource: EventSource | null = null;
  if (!isStaticPreviewHost() && typeof window !== 'undefined' && typeof EventSource !== 'undefined') {
    try {
      eventSource = new EventSource('/api/events');
      eventSource.addEventListener('sync', (ev) => {
        try {
          const payload = JSON.parse((ev as MessageEvent).data) as { entity?: string };
          triggerDebounced(payload.entity || 'all');
        } catch {
          triggerDebounced('all');
        }
      });
    } catch {
      // Fallback safely when SSE endpoint isn't active (e.g., static edge)
    }
  }

  const supabase = getSupabaseBrowserClient();
  const channel = supabase
    ? supabase
        .channel('imperiya-live-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tours' }, () => triggerDebounced('tours'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'hotels' }, () => triggerDebounced('hotels'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, () => triggerDebounced('offers'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'news' }, () => triggerDebounced('news'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'website_settings' }, () =>
          triggerDebounced('settings')
        )
        .on('postgres_changes', { event: '*', schema: 'public', table: 'destinations' }, () =>
          triggerDebounced('destinations')
        )
        .subscribe()
    : null;

  return () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    eventSource?.close();
    if (channel && supabase) {
      supabase.removeChannel(channel);
    }
  };
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (isStaticPreviewHost()) {
    return DEFAULT_SITE_SETTINGS;
  }
  try {
    const res = await fetch('/api/site-settings', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return DEFAULT_SITE_SETTINGS;
    }
    const data = await parseJson<{ settings?: Partial<SiteSettings> | null }>(res);
    return normalizeSiteSettings(data?.settings);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchDestinations(): Promise<Destination[]> {
  if (isStaticPreviewHost()) {
    return getSeedDestinationsWithCounts();
  }
  try {
    const res = await fetch('/api/destinations', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return getSeedDestinationsWithCounts();
    }
    const data = await parseJson<{ items?: Destination[] }>(res);
    const items = asArray<Destination>(data?.items);
    return items.length > 0 ? items : getSeedDestinationsWithCounts();
  } catch {
    return getSeedDestinationsWithCounts();
  }
}

export async function fetchHotels(): Promise<Hotel[]> {
  if (isStaticPreviewHost()) {
    return getSeedHotels();
  }
  try {
    const res = await fetch('/api/hotels', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return getSeedHotels();
    }
    const data = await parseJson<{ items?: Hotel[] }>(res);
    const items = asArray<Hotel>(data?.items);
    return items.length > 0 ? items : getSeedHotels();
  } catch {
    return getSeedHotels();
  }
}

export async function fetchOffers(): Promise<Offer[]> {
  if (isStaticPreviewHost()) {
    return getSeedOffers();
  }
  try {
    const res = await fetch('/api/offers', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return getSeedOffers();
    }
    const data = await parseJson<{ items?: Offer[] }>(res);
    const items = asArray<Offer>(data?.items);
    return items.length > 0 ? items : getSeedOffers();
  } catch {
    return getSeedOffers();
  }
}

export async function fetchNews(): Promise<NewsItem[]> {
  if (isStaticPreviewHost()) {
    return getSeedNews();
  }
  try {
    const res = await fetch('/api/news', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return getSeedNews();
    }
    const data = await parseJson<{ items?: NewsItem[] }>(res);
    const items = asArray<NewsItem>(data?.items);
    return items.length > 0 ? items : getSeedNews();
  } catch {
    return getSeedNews();
  }
}

export async function fetchTours(filters: CatalogFilters): Promise<PaginatedToursResponse> {
  if (isStaticPreviewHost()) {
    return querySeedTours(filters);
  }
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.country) params.set('country', filters.country);
  if (filters.destination) params.set('destination', filters.destination);
  if (filters.stars) params.set('stars', String(filters.stars));
  if (filters.minPrice !== undefined) params.set('minPrice', String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice));
  if (filters.duration) params.set('duration', String(filters.duration));
  if (filters.departureDate) params.set('departureDate', filters.departureDate);
  if (filters.mealPlan) params.set('mealPlan', filters.mealPlan);
  if (filters.verificationStatus) params.set('verificationStatus', filters.verificationStatus);
  if (filters.featured) params.set('featured', 'true');
  if (filters.specialOffer) params.set('specialOffer', 'true');
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));

  try {
    const res = await fetch(`/api/tours?${params.toString()}`, { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return querySeedTours(filters);
    }
    const data = await parseJson<unknown>(res);
    return normalizePaginatedToursResponse(data, filters.limit || 12);
  } catch {
    return querySeedTours(filters);
  }
}

export async function fetchBookingToursSelector(): Promise<Tour[]> {
  if (isStaticPreviewHost()) {
    return getCachedSeedTours();
  }
  try {
    const res = await fetch('/api/tours?selector=1', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return getCachedSeedTours();
    }
    const data = await parseJson<{ items?: Tour[] }>(res);
    const items = asArray<Tour>(data?.items);
    return items.length > 0 ? items : getCachedSeedTours();
  } catch {
    return getCachedSeedTours();
  }
}

export async function fetchTourById(idOrSlug: string): Promise<Tour> {
  if (isStaticPreviewHost()) {
    const fallback = findSeedTourByIdOrSlug(idOrSlug);
    if (fallback) return fallback;
    throw new Error('Tour not found');
  }
  try {
    const res = await fetch(`/api/tours/${encodeURIComponent(idOrSlug)}`, { cache: 'no-store' });
    if (isHtmlResponse(res) || res.status >= 500) {
      const fallback = findSeedTourByIdOrSlug(idOrSlug);
      if (fallback) return fallback;
    }
    const data = await parseJson<{ tour?: Tour }>(res);
    if (!data?.tour || typeof data.tour !== 'object') {
      const fallback = findSeedTourByIdOrSlug(idOrSlug);
      if (fallback) return fallback;
      throw new Error('Tour not found');
    }
    return data.tour;
  } catch (err) {
    const fallback = findSeedTourByIdOrSlug(idOrSlug);
    if (fallback) return fallback;
    throw err;
  }
}

export async function submitBooking(payload: {
  tourId: string;
  countrySnapshot?: string;
  hotelSnapshot?: string;
  customerName: string;
  phoneNumber: string;
  customerEmail?: string;
  adultsCount: number;
  childrenCount: number;
  departureDate: string;
  message: string;
}): Promise<PublicBookingConfirmation & { confirmationToken: string }> {
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJson<{ booking?: PublicBookingConfirmation & { confirmationToken: string } }>(
    res
  );
  if (!data?.booking) {
    throw new Error('Invalid booking response');
  }
  return data.booking;
}

export async function fetchBookingConfirmation(
  code: string,
  token: string
): Promise<PublicBookingConfirmation> {
  const cleanCode = code.trim().toUpperCase();
  const cleanToken = token.trim();
  const res = await fetch(`/api/bookings/${encodeURIComponent(cleanCode)}`, {
    cache: 'no-store',
    headers: cleanToken ? { 'x-booking-token': cleanToken } : undefined,
  });
  const data = await parseJson<{ booking?: PublicBookingConfirmation }>(res);
  if (!data?.booking) {
    throw new Error('Booking confirmation not found');
  }
  return data.booking;
}

export async function fetchApprovedReviews(): Promise<Review[]> {
  if (isStaticPreviewHost()) {
    return [];
  }
  try {
    const res = await fetch('/api/reviews', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return [];
    }
    const data = await parseJson<{ items?: Review[] }>(res);
    return asArray<Review>(data?.items);
  } catch {
    return [];
  }
}

export async function submitReview(payload: {
  bookingCode: string;
  tourId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<{ review: Review; message: string }> {
  const res = await fetch('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<{ review: Review; message: string }>(res);
}

export async function fetchPublicConfig(): Promise<{
  whatsappNumber: string;
  telegramUsername: string;
  telegramUrl: string;
  phoneDisplay: string;
  phoneHref: string;
}> {
  const fallback = {
    whatsappNumber: DEFAULT_SITE_SETTINGS.whatsappNumber,
    telegramUsername: 'Imperialtravel_Andijon',
    telegramUrl: DEFAULT_SITE_SETTINGS.telegramUrl,
    phoneDisplay: DEFAULT_SITE_SETTINGS.phoneDisplay,
    phoneHref: DEFAULT_SITE_SETTINGS.phoneHref,
  };
  if (isStaticPreviewHost()) {
    return fallback;
  }
  try {
    const res = await fetch('/api/public-config', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return fallback;
    }
    return parseJson(res);
  } catch {
    return fallback;
  }
}

// Admin API
export async function fetchAdminStatus(): Promise<{
  configured: boolean;
  envOverride: boolean;
  supabaseAuthEnabled?: boolean;
  supabaseSchemaReady?: boolean;
  storageMode?: string;
  staticPreview?: boolean;
}> {
  if (isStaticPreviewHost()) {
    return {
      configured: true,
      envOverride: false,
      supabaseAuthEnabled: false,
      supabaseSchemaReady: false,
      storageMode: 'static-preview',
      staticPreview: true,
    };
  }
  try {
    const res = await fetch('/api/admin/status', { cache: 'no-store' });
    if (!res.ok || isHtmlResponse(res)) {
      return {
        configured: false,
        envOverride: false,
        supabaseAuthEnabled: false,
        supabaseSchemaReady: false,
        storageMode: 'unconfigured',
      };
    }
    return parseJson(res);
  } catch {
    return {
      configured: false,
      envOverride: false,
      supabaseAuthEnabled: false,
      supabaseSchemaReady: false,
      storageMode: 'unconfigured',
    };
  }
}

export async function claimAdminPassword(
  password: string,
  username = 'impe'
): Promise<{ token: string; expiresAt: string }> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJson(res);
}

export async function loginAdmin(
  password: string,
  username = 'impe'
): Promise<{ token: string; expiresAt: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJson(res);
}

export async function changeAdminPasswordApi(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; token: string; expiresAt: string }> {
  const res = await fetch('/api/admin/change-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return parseJson(res);
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchAdminStats(token: string): Promise<AdminStats> {
  const res = await fetch('/api/admin/stats', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJson<{ stats?: AdminStats }>(res);
  if (!data?.stats || typeof data.stats !== 'object') {
    throw new Error('Failed to load admin stats');
  }
  return data.stats;
}

export async function fetchAdminTours(
  token: string,
  filters: CatalogFilters
): Promise<PaginatedToursResponse> {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.country) params.set('country', filters.country);
  if (filters.verificationStatus) params.set('verificationStatus', filters.verificationStatus);
  if (filters.availability) params.set('availability', filters.availability);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));

  const res = await fetch(`/api/admin/tours?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJson<unknown>(res);
  return normalizePaginatedToursResponse(data, filters.limit || 15);
}

export async function saveAdminTour(
  token: string,
  tour: Partial<Tour>,
  isNew: boolean
): Promise<Tour> {
  const url = isNew ? '/api/admin/tours' : `/api/admin/tours/${encodeURIComponent(tour.id || '')}`;
  const res = await fetch(url, {
    method: isNew ? 'POST' : 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(tour),
  });
  const data = await parseJson<{ tour: Tour }>(res);
  return data.tour;
}

export async function deleteAdminTour(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/tours/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson(res);
}

export async function uploadAdminPhoto(
  token: string,
  dataUrl: string,
  meta?: { category?: MediaCategory; altText?: string }
): Promise<string> {
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      dataUrl,
      category: meta?.category || 'general',
      altText: meta?.altText || '',
    }),
  });
  const data = await parseJson<{ url: string }>(res);
  return data.url;
}

export async function fetchAdminMedia(token: string): Promise<MediaItem[]> {
  const res = await fetch('/api/admin/media', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJson<{ items?: MediaItem[] }>(res);
  return asArray<MediaItem>(data?.items);
}

export async function deleteAdminMedia(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson(res);
}

export async function fetchAdminHotels(token: string): Promise<Hotel[]> {
  const res = await fetch('/api/admin/hotels', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJson<{ items?: Hotel[] }>(res);
  return asArray<Hotel>(data?.items);
}

export async function saveAdminHotel(
  token: string,
  hotel: Partial<Hotel>,
  isNew: boolean
): Promise<Hotel> {
  const url = isNew ? '/api/admin/hotels' : `/api/admin/hotels/${encodeURIComponent(hotel.id || '')}`;
  const res = await fetch(url, {
    method: isNew ? 'POST' : 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(hotel),
  });
  const data = await parseJson<{ hotel: Hotel }>(res);
  return data.hotel;
}

export async function deleteAdminHotel(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/hotels/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson(res);
}

export async function fetchAdminOffers(token: string): Promise<Offer[]> {
  const res = await fetch('/api/admin/offers', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJson<{ items?: Offer[] }>(res);
  return asArray<Offer>(data?.items);
}

export async function saveAdminOffer(
  token: string,
  offer: Partial<Offer>,
  isNew: boolean
): Promise<Offer> {
  const url = isNew ? '/api/admin/offers' : `/api/admin/offers/${encodeURIComponent(offer.id || '')}`;
  const res = await fetch(url, {
    method: isNew ? 'POST' : 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(offer),
  });
  const data = await parseJson<{ offer: Offer }>(res);
  return data.offer;
}

export async function deleteAdminOffer(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/offers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson(res);
}

export async function fetchAdminNews(token: string): Promise<NewsItem[]> {
  const res = await fetch('/api/admin/news', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJson<{ items?: NewsItem[] }>(res);
  return asArray<NewsItem>(data?.items);
}

export async function saveAdminNews(
  token: string,
  item: Partial<NewsItem>,
  isNew: boolean
): Promise<NewsItem> {
  const url = isNew ? '/api/admin/news' : `/api/admin/news/${encodeURIComponent(item.id || '')}`;
  const res = await fetch(url, {
    method: isNew ? 'POST' : 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(item),
  });
  const data = await parseJson<{ item: NewsItem }>(res);
  return data.item;
}

export async function deleteAdminNews(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/news/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson(res);
}

export async function fetchAdminBookings(
  token: string,
  filters: { q?: string; status?: BookingStatus | '' } = {}
): Promise<Booking[]> {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.status) params.set('status', filters.status);
  const res = await fetch(`/api/admin/bookings?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJson<{ items?: Booking[] }>(res);
  return asArray<Booking>(data?.items);
}

export async function downloadAdminBookingsCsv(
  token: string,
  filters: { q?: string; status?: BookingStatus | '' } = {}
): Promise<void> {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.status) params.set('status', filters.status);
  const res = await fetch(`/api/admin/bookings/export?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Failed to export CSV');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `imperiya-bookings-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function patchAdminBookingStatus(
  token: string,
  id: string,
  status: BookingStatus
): Promise<void> {
  const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  await parseJson(res);
}

export async function fetchAdminReviews(token: string): Promise<Review[]> {
  const res = await fetch('/api/admin/reviews', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await parseJson<{ items?: Review[] }>(res);
  return asArray<Review>(data?.items);
}

export async function saveAdminReview(
  token: string,
  review: Partial<Review>,
  id?: string
): Promise<Review> {
  const url = id ? `/api/admin/reviews/${encodeURIComponent(id)}` : '/api/admin/reviews';
  const res = await fetch(url, {
    method: id ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(review),
  });
  const data = await parseJson<{ review: Review }>(res);
  return data.review;
}

export async function patchAdminReviewApproval(
  token: string,
  id: string,
  isApproved: boolean
): Promise<void> {
  const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ isApproved }),
  });
  await parseJson(res);
}

export async function deleteAdminReview(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson(res);
}

export async function saveAdminSiteSettings(
  token: string,
  settings: Partial<SiteSettings>
): Promise<SiteSettings> {
  const res = await fetch('/api/admin/site-settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settings),
  });
  const data = await parseJson<{ settings?: Partial<SiteSettings> | null }>(res);
  return normalizeSiteSettings(data?.settings);
}

export async function saveAdminDestination(
  token: string,
  dest: Partial<Destination>,
  isNew = true
): Promise<Destination> {
  const url = isNew
    ? '/api/admin/destinations'
    : `/api/admin/destinations/${encodeURIComponent(dest.id || '')}`;
  const res = await fetch(url, {
    method: isNew ? 'POST' : 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dest),
  });
  const data = await parseJson<{ destination: Destination }>(res);
  return data.destination;
}

export async function deleteAdminDestination(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/admin/destinations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  await parseJson(res);
}

export async function downloadProjectSourceZip(): Promise<void> {
  const res = await fetch('/IMPERIYA-TRAVEL-FINAL.zip', {
    cache: 'no-store',
  });
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok || !contentType.includes('zip')) {
    throw new Error('ZIP archive download failed');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'IMPERIYA-TRAVEL-FINAL.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export interface ExportFileEntry {
  path: string;
  name: string;
  size: number;
}

export async function fetchExportManifest(
  folder: 'src' | 'api' | 'supabase' | 'public' | 'database' | 'root'
): Promise<ExportFileEntry[]> {
  const res = await fetch(`/api/export-manifest?folder=${encodeURIComponent(folder)}`, {
    cache: 'no-store',
  });
  const data = await parseJson<{ folder?: string; files?: ExportFileEntry[] }>(res);
  return asArray<ExportFileEntry>(data?.files);
}

export async function fetchRawExportBlob(filePath: string): Promise<Blob> {
  const res = await fetch(`/api/export-file?path=${encodeURIComponent(filePath)}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Fayl yuklanmadi: ${filePath} (${res.status})`);
  }
  return res.blob();
}

export async function downloadRawExportFile(filePath: string, fileName?: string): Promise<void> {
  const blob = await fetchRawExportBlob(filePath);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || filePath.split('/').pop() || 'file';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
