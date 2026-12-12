import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import JSZip from 'jszip';
import { createServer as createViteServer } from 'vite';
import {
  changeAdminPassword,
  claimInitialAdminPassword,
  createAdminSession,
  ensureInitialAdminPasswordFromEnv,
  getAdminAuthStatus,
  requireAdmin,
  revokeAdminSession,
  verifyAdminPassword,
  verifyAdminUsername,
} from './src/server/auth.ts';
import {
  checkLocalRateLimit,
  createBookingRecord,
  createMediaItem,
  createReviewRecord,
  deleteDestination,
  deleteHotelById,
  deleteMediaItemById,
  deleteNewsById,
  deleteOfferById,
  deleteReviewById,
  deleteTourById,
  findBookingByCode,
  findPublicBookingConfirmation,
  getAdminStats,
  getSiteSettings,
  getTourByIdOrSlug,
  listAllTourSlugs,
  listDestinations,
  listHotels,
  listMediaItems,
  listNews,
  listOffers,
  listPublishedToursSelector,
  listReviews,
  queryAdminBookings,
  queryTours,
  saveSiteSettings,
  setReviewApproval,
  subscribeDbChanges,
  TourDeleteConflictError,
  updateBookingStatus,
  updateReviewRecord,
  upsertDestination,
  upsertHotel,
  upsertNews,
  upsertOffer,
  upsertTour,
} from './src/server/db.ts';
import { enrichHotelsWithTourMedia } from './src/shared/catalog.ts';
import { getClientIp } from './src/shared/rateLimit.ts';
import {
  getSupabaseStorageBucket,
  isSupabaseSchemaReady,
  isSupabaseServerConfigured,
} from './src/server/supabaseAdmin.ts';
import type {
  BookingStatus,
  CatalogFilters,
  MealPlan,
  MediaCategory,
  TourSortOption,
} from './src/shared/types.ts';
import {
  validateBookingInput,
  validateDestinationInput,
  validateHotelInput,
  validateNewsInput,
  validateOfferInput,
  validateReviewInput,
  validateSiteSettingsInput,
  validateTourInput,
} from './src/shared/validation.ts';
import type { VercelRequest, VercelResponse } from './api/_lib/types.ts';
import vercelHealthHandler from './api/health.ts';
import vercelPingHandler from './api/ping.ts';
import vercelSiteSettingsHandler from './api/site-settings.ts';
import vercelDestinationsHandler from './api/destinations.ts';
import vercelHotelsHandler from './api/hotels.ts';
import vercelOffersHandler from './api/offers.ts';
import vercelNewsHandler from './api/news.ts';
import vercelToursHandler from './api/tours.ts';
import vercelTourByIdHandler from './api/tours/[id].ts';
import vercelBookingsHandler from './api/bookings.ts';
import vercelBookingByCodeHandler from './api/bookings/[code].ts';
import vercelReviewsHandler from './api/reviews.ts';
import vercelPublicConfigHandler from './api/public-config.ts';
import vercelSitemapHandler from './api/sitemap.ts';
import vercelAdminStatusHandler from './api/admin/status.ts';
import vercelAdminClaimHandler from './api/admin/claim.ts';
import vercelAdminLoginHandler from './api/admin/login.ts';
import vercelAdminStatsHandler from './api/admin/stats.ts';
import vercelAdminToursHandler from './api/admin/tours.ts';
import vercelAdminTourByIdHandler from './api/admin/tours/[id].ts';
import vercelAdminHotelsHandler from './api/admin/hotels.ts';
import vercelAdminHotelByIdHandler from './api/admin/hotels/[id].ts';
import vercelAdminOffersHandler from './api/admin/offers.ts';
import vercelAdminOfferByIdHandler from './api/admin/offers/[id].ts';
import vercelAdminNewsHandler from './api/admin/news.ts';
import vercelAdminNewsByIdHandler from './api/admin/news/[id].ts';
import vercelAdminDestinationsHandler from './api/admin/destinations.ts';
import vercelAdminDestinationByIdHandler from './api/admin/destinations/[id].ts';
import vercelAdminBookingsHandler from './api/admin/bookings.ts';
import vercelAdminBookingByIdHandler from './api/admin/bookings/[id].ts';
import vercelAdminBookingsExportHandler from './api/admin/bookings/export.ts';
import vercelAdminReviewsHandler from './api/admin/reviews.ts';
import vercelAdminReviewByIdHandler from './api/admin/reviews/[id].ts';
import vercelAdminMediaHandler from './api/admin/media.ts';
import vercelAdminMediaByIdHandler from './api/admin/media/[id].ts';
import vercelAdminUploadHandler from './api/admin/upload.ts';
import vercelAdminSiteSettingsHandler from './api/admin/site-settings.ts';

dotenv.config();
ensureInitialAdminPasswordFromEnv();

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve('public/uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

type VercelRouteHandler = (req: VercelRequest, res: VercelResponse) => unknown | Promise<unknown>;

async function runVercelBridge(
  handler: VercelRouteHandler,
  req: express.Request,
  res: express.Response,
  extraQuery: Record<string, string | undefined> = {}
) {
  const mergedQuery: Record<string, string | string[] | undefined> = {};
  for (const [key, val] of Object.entries(req.query)) {
    if (typeof val === 'string' || Array.isArray(val)) {
      mergedQuery[key] = val as string | string[];
    }
  }
  for (const [key, val] of Object.entries(extraQuery)) {
    if (val !== undefined) mergedQuery[key] = val;
  }
  await handler(
    {
      method: req.method,
      headers: req.headers,
      query: mergedQuery,
      body: req.body,
    },
    res as unknown as VercelResponse
  );
}

function detectImageExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeCsvCell(raw: string | number | null | undefined): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

function getBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

type BackendStorageMode = 'supabase' | 'local' | 'unconfigured';

async function getBackendStorageMode(): Promise<BackendStorageMode> {
  if (isSupabaseServerConfigured()) {
    const schemaReady = await isSupabaseSchemaReady();
    if (schemaReady) return 'supabase';
  }
  if (process.env.NODE_ENV !== 'production' || process.env.LOCAL_PREVIEW_MODE === 'true') {
    return 'local';
  }
  return 'unconfigured';
}

function sendUnconfiguredStorageResponse(res: express.Response) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(503).json({
    error:
      'Production database is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment variables.',
    storageMode: 'unconfigured',
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use('/uploads', (_req, res) => {
    res.status(404).end();
  });

  // SEO: robots.txt
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /tours',
        'Allow: /tours/',
        'Allow: /countries',
        'Allow: /destinations',
        'Allow: /hotels',
        'Allow: /news',
        'Allow: /about',
        'Allow: /reviews',
        'Allow: /contact',
        'Allow: /booking',
        'Allow: /faq',
        'Allow: /privacy',
        'Allow: /terms',
        'Disallow: /admin',
        'Disallow: /api/',
        'Disallow: /booking/confirmed',
        'Disallow: /deliverables',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  // SEO: dynamic sitemap.xml including all public pages & available tours
  app.get('/sitemap.xml', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelSitemapHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    const baseUrl = getBaseUrl(req);
    const tours = listAllTourSlugs();
    const today = new Date().toISOString().split('T')[0];

    const staticUrls = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'daily' },
      { loc: `${baseUrl}/tours`, priority: '0.9', changefreq: 'daily' },
      { loc: `${baseUrl}/countries`, priority: '0.8', changefreq: 'weekly' },
      { loc: `${baseUrl}/destinations`, priority: '0.8', changefreq: 'weekly' },
      { loc: `${baseUrl}/hotels`, priority: '0.8', changefreq: 'weekly' },
      { loc: `${baseUrl}/news`, priority: '0.7', changefreq: 'weekly' },
      { loc: `${baseUrl}/about`, priority: '0.7', changefreq: 'monthly' },
      { loc: `${baseUrl}/reviews`, priority: '0.7', changefreq: 'weekly' },
      { loc: `${baseUrl}/contact`, priority: '0.7', changefreq: 'monthly' },
      { loc: `${baseUrl}/booking`, priority: '0.8', changefreq: 'weekly' },
      { loc: `${baseUrl}/faq`, priority: '0.6', changefreq: 'monthly' },
      { loc: `${baseUrl}/privacy`, priority: '0.4', changefreq: 'yearly' },
      { loc: `${baseUrl}/terms`, priority: '0.4', changefreq: 'yearly' },
    ];

    const tourUrls = tours.map((t) => ({
      loc: `${baseUrl}/tours/${escapeXml(t.slug)}`,
      lastmod: t.updatedAt.split('T')[0] || today,
      priority: '0.8',
      changefreq: 'weekly',
    }));

    const xmlEntries = [
      ...staticUrls.map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      ),
      ...tourUrls.map(
        (u) =>
          `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      ),
    ].join('\n');

    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlEntries}\n</urlset>`);
  });

  // Ultra-fast keep-alive endpoint for 24/7 uptime monitoring (never touches Supabase)
  app.get('/api/ping', async (req, res) => {
    await runVercelBridge(vercelPingHandler, req, res);
  });

  // Health Check
  app.get('/api/health', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelHealthHandler, req, res);
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    if (mode === 'unconfigured') {
      res.status(503).json({
        ok: false,
        service: 'IMPERIYA TRAVEL.UZ',
        storageMode: 'unconfigured',
        supabaseConfigured: false,
        supabaseSchemaReady: false,
        storageBucket: getSupabaseStorageBucket(),
        timestamp: new Date().toISOString(),
      });
      return;
    }
    res.json({
      ok: true,
      service: 'IMPERIYA TRAVEL.UZ',
      storageMode: 'local-preview',
      supabaseConfigured: isSupabaseServerConfigured(),
      supabaseSchemaReady: false,
      storageBucket: getSupabaseStorageBucket(),
      timestamp: new Date().toISOString(),
    });
  });

  // Live Sync SSE stream (notifies open public & admin browsers immediately on DB updates)
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    const unsubscribe = subscribeDbChanges((event) => {
      res.write(`event: sync\ndata: ${JSON.stringify(event)}\n\n`);
    });
    const heartbeat = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });

  // Public API: Site settings (Hero, Special offer, About Us, Contact channels)
  app.get('/api/site-settings', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelSiteSettingsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ settings: getSiteSettings() });
    } catch (err) {
      console.error('Failed to load site settings:', err);
      res.status(500).json({ error: 'Failed to load site settings' });
    }
  });

  // Public API: Destinations
  app.get('/api/destinations', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelDestinationsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listDestinations() });
    } catch (err) {
      console.error('Failed to list destinations:', err);
      res.status(500).json({ error: 'Failed to load destinations' });
    }
  });

  // Public API: Hotels
  app.get('/api/hotels', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelHotelsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      const enriched = enrichHotelsWithTourMedia(listHotels(false), listPublishedToursSelector());
      res.json({ items: enriched });
    } catch (err) {
      console.error('Failed to list hotels:', err);
      res.status(500).json({ error: 'Failed to load hotels' });
    }
  });

  // Public API: Offers
  app.get('/api/offers', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelOffersHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listOffers(false) });
    } catch (err) {
      console.error('Failed to list offers:', err);
      res.status(500).json({ error: 'Failed to load offers' });
    }
  });

  // Public API: News & Announcements
  app.get('/api/news', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelNewsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listNews(false) });
    } catch (err) {
      console.error('Failed to list news:', err);
      res.status(500).json({ error: 'Failed to load news' });
    }
  });

  // Public API: Tours catalog with filters, sorting & pagination
  app.get('/api/tours', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelToursHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      const slugParam = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
      if (slugParam) {
        const matchedTour = getTourByIdOrSlug(slugParam);
        const items =
          matchedTour && matchedTour.isAvailable && matchedTour.publicationStatus !== 'draft'
            ? [matchedTour]
            : [];
        res.json({
          items,
          total: items.length,
          page: 1,
          limit: 1,
          totalPages: 1,
          verifiedTotal: items.filter((item) => item.verificationStatus === 'verified').length,
        });
        return;
      }
      if (req.query.selector === '1') {
        const allTours = listPublishedToursSelector();
        res.json({
          items: allTours,
          total: allTours.length,
          page: 1,
          limit: Math.max(1, allTours.length),
          totalPages: 1,
          verifiedTotal: allTours.filter((item) => item.verificationStatus === 'verified').length,
        });
        return;
      }
      const rawSort = typeof req.query.sort === 'string' ? req.query.sort : 'default';
      const sort = ['default', 'price_asc', 'price_desc', 'newest', 'stars_desc'].includes(rawSort)
        ? (rawSort as TourSortOption)
        : 'default';
      const filters: CatalogFilters = {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        country: typeof req.query.country === 'string' ? req.query.country : undefined,
        destination: typeof req.query.destination === 'string' ? req.query.destination : undefined,
        stars: req.query.stars ? Number(req.query.stars) : undefined,
        minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
        maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
        duration: req.query.duration ? Number(req.query.duration) : undefined,
        departureDate: typeof req.query.departureDate === 'string' ? req.query.departureDate : undefined,
        mealPlan: typeof req.query.mealPlan === 'string' ? (req.query.mealPlan as MealPlan) : undefined,
        verificationStatus:
          req.query.verificationStatus === 'verified' || req.query.verificationStatus === 'unverified'
            ? req.query.verificationStatus
            : undefined,
        featured: req.query.featured === 'true',
        specialOffer: req.query.specialOffer === 'true',
        sort,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 12,
      };
      res.json(queryTours(filters, false));
    } catch (err) {
      console.error('Failed to query tours:', err);
      res.status(500).json({ error: 'Failed to query tours' });
    }
  });

  // Public API: Single Tour detail
  app.get('/api/tours/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelTourByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      const tour = getTourByIdOrSlug(req.params.id);
      if (!tour || !tour.isAvailable || tour.publicationStatus === 'draft') {
        res.status(404).json({ error: 'Tour not found' });
        return;
      }
      res.json({ tour });
    } catch (err) {
      console.error('Failed to fetch tour:', err);
      res.status(500).json({ error: 'Failed to load tour' });
    }
  });

  // Public API: Create booking
  app.post('/api/bookings', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelBookingsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      const ip = getClientIp(req.headers, req.ip || 'unknown');
      const rate = checkLocalRateLimit('booking-submit', ip, 10, 15 * 60_000);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({
          error: 'Too many booking requests. Please wait a few minutes before trying again.',
        });
        return;
      }

      const validated = validateBookingInput(req.body ?? {});
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }

      const tour = getTourByIdOrSlug(validated.data.tourId);
      if (!tour || !tour.isAvailable || tour.publicationStatus === 'draft') {
        res.status(404).json({ error: 'Selected tour is not available' });
        return;
      }

      const booking = createBookingRecord({
        ...validated.data,
        tourId: tour.id,
        tourTitleSnapshot: `${tour.id} · ${tour.hotelName} (${tour.destination}, ${tour.country})`,
        countrySnapshot: validated.data.countrySnapshot || tour.country,
        hotelSnapshot: validated.data.hotelSnapshot || tour.hotelName,
      });
      res.status(201).json({
        booking: {
          bookingCode: booking.bookingCode,
          confirmationToken: booking.confirmationToken,
          tourId: booking.tourId,
          tourTitleSnapshot: booking.tourTitleSnapshot,
          countrySnapshot: booking.countrySnapshot,
          hotelSnapshot: booking.hotelSnapshot,
          customerNameMasked: booking.customerNameMasked || 'Guest',
          adultsCount: booking.adultsCount,
          childrenCount: booking.childrenCount,
          travelersCount: booking.travelersCount,
          departureDate: booking.departureDate,
          status: booking.status,
          createdAt: booking.createdAt,
        },
      });
    } catch (err) {
      console.error('Failed to create booking:', err);
      res.status(500).json({ error: 'Failed to submit booking request' });
    }
  });

  // Public API: Booking Confirmation Lookup by unique BK-* reference + x-booking-token header
  app.get('/api/bookings/:code', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelBookingByCodeHandler, req, res, { code: String(req.params.code) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      const ip = getClientIp(req.headers, req.ip || 'unknown');
      const rate = checkLocalRateLimit('booking-lookup', ip, 30, 10 * 60_000);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({
          error: 'Too many confirmation lookup attempts. Please wait a few minutes.',
        });
        return;
      }

      if (req.query.token !== undefined) {
        res.status(400).json({
          error: 'Confirmation tokens are not accepted in URL query parameters. Send the token via the x-booking-token header.',
        });
        return;
      }

      const code = String(req.params.code || '').trim().toUpperCase();
      if (!/^BK-[A-Z0-9]{4,16}$/.test(code)) {
        res.status(400).json({ error: 'Invalid booking reference format' });
        return;
      }
      const rawHeaderToken = req.headers['x-booking-token'];
      const token =
        typeof rawHeaderToken === 'string'
          ? rawHeaderToken.trim()
          : Array.isArray(rawHeaderToken) && typeof rawHeaderToken[0] === 'string'
            ? rawHeaderToken[0].trim()
            : '';

      if (!token) {
        res.status(403).json({
          error: 'Booking confirmation token header (x-booking-token) is required to view details.',
        });
        return;
      }

      const result = findPublicBookingConfirmation(code, token);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({ booking: result.booking });
    } catch (err) {
      console.error('Failed to lookup booking:', err);
      res.status(500).json({ error: 'Failed to load booking confirmation' });
    }
  });

  // Public API: Approved reviews only
  app.get('/api/reviews', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelReviewsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listReviews(true) });
    } catch (err) {
      console.error('Failed to load reviews:', err);
      res.status(500).json({ error: 'Failed to load reviews' });
    }
  });

  // Public API: Submit review (requires genuine bookingCode)
  app.post('/api/reviews', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelReviewsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    try {
      res.setHeader('Cache-Control', 'no-store');
      const ip = getClientIp(req.headers, req.ip || 'unknown');
      const rate = checkLocalRateLimit('review-submit', ip, 6, 15 * 60_000);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({
          error: 'Too many review submissions. Please wait a few minutes.',
        });
        return;
      }

      const validated = validateReviewInput(req.body ?? {}, { isAdmin: false });
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const existingBooking = findBookingByCode(validated.data.bookingCode);
      if (!existingBooking) {
        res.status(404).json({
          error: 'Booking code not found. Only verified travelers with a booking reference can submit a review.',
        });
        return;
      }

      const review = createReviewRecord({
        ...validated.data,
        tourId: existingBooking.tourId,
        isApproved: false,
      });
      res.status(201).json({
        review,
        message: 'Review submitted for administrator verification.',
      });
    } catch (err) {
      console.error('Failed to submit review:', err);
      res.status(500).json({ error: 'Failed to submit review' });
    }
  });

  // Public Config: Contact channels (derived from SiteSettings + env fallbacks)
  app.get('/api/public-config', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelPublicConfigHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    const settings = getSiteSettings();
    const telegramHandle = settings.telegramUrl.replace(/^https?:\/\/t\.me\//i, '').replace(/^@/, '');
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      whatsappNumber: settings.whatsappNumber || process.env.WHATSAPP_NUMBER?.trim() || '',
      telegramUsername: telegramHandle || process.env.TELEGRAM_USERNAME?.trim() || 'Imperialtravel_Andijon',
      telegramUrl: settings.telegramUrl,
      phoneDisplay: settings.phoneDisplay,
      phoneHref: settings.phoneHref,
    });
  });

  // Admin Auth Routes
  app.get('/api/admin/status', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminStatusHandler, req, res);
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    if (mode === 'unconfigured') {
      res.json({
        configured: false,
        envOverride: false,
        supabaseAuthEnabled: false,
        storageMode: 'unconfigured',
      });
      return;
    }
    res.json({
      ...getAdminAuthStatus(),
      supabaseAuthEnabled: false,
      storageMode: 'local-preview',
    });
  });

  app.post('/api/admin/claim', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminClaimHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req.headers, req.ip || 'unknown');
    const rate = checkLocalRateLimit('admin-claim', ip, 6, 15 * 60_000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username && !verifyAdminUsername(username)) {
      res.status(400).json({ error: 'Invalid administrator username.' });
      return;
    }
    const claimed = claimInitialAdminPassword(password, username);
    if (!claimed.ok) {
      res.status(400).json({ error: claimed.error });
      return;
    }
    const session = createAdminSession();
    res.status(201).json({ token: session.token, expiresAt: session.expiresAt });
  });

  app.post('/api/admin/login', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminLoginHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req.headers, req.ip || 'unknown');
    const rate = checkLocalRateLimit('admin-login', ip, 10, 15 * 60_000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes and try again.' });
      return;
    }
    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if ((username && !verifyAdminUsername(username)) || !password || !verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Invalid administrator credentials' });
      return;
    }
    const session = createAdminSession();
    res.json({ token: session.token, expiresAt: session.expiresAt });
  });

  app.post('/api/admin/change-password', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      res.status(400).json({
        error: 'Manage passwords inside Supabase Authentication when cloud mode is active.',
      });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const ip = getClientIp(req.headers, req.ip || 'unknown');
      const rate = checkLocalRateLimit('admin-change-password', ip, 10, 15 * 60_000);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({ error: 'Too many password change attempts. Please wait a few minutes.' });
        return;
      }
      const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      const changed = changeAdminPassword(currentPassword, newPassword);
      if (!changed.ok) {
        res.status(400).json({ error: changed.error });
        return;
      }
      res.json({ ok: true, token: changed.token, expiresAt: changed.expiresAt });
    });
  });

  app.post('/api/admin/logout', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      res.json({ ok: true });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const token = req.headers.authorization!.slice('Bearer '.length).trim();
      revokeAdminSession(token);
      res.json({ ok: true });
    });
  });

  // Protected Admin Routes (bridge directly to Supabase PostgreSQL + Storage when configured)
  app.get('/api/admin/stats', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminStatsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ stats: getAdminStats() });
    });
  });

  app.get('/api/admin/tours', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminToursHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'no-store');
      const filters: CatalogFilters = {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        country: typeof req.query.country === 'string' ? req.query.country : undefined,
        verificationStatus:
          req.query.verificationStatus === 'verified' || req.query.verificationStatus === 'unverified'
            ? req.query.verificationStatus
            : undefined,
        availability:
          req.query.availability === 'available' || req.query.availability === 'unavailable'
            ? req.query.availability
            : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      };
      res.json(queryTours(filters, true));
    });
  });

  app.post('/api/admin/tours', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminToursHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateTourInput(req.body ?? {});
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const saved = upsertTour(validated.data);
      res.status(201).json({ tour: saved });
    });
  });

  app.put('/api/admin/tours/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminTourByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateTourInput({ ...(req.body ?? {}), id: req.params.id });
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const saved = upsertTour(validated.data);
      res.json({ tour: saved });
    });
  });

  app.delete('/api/admin/tours/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminTourByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      try {
        const deleted = deleteTourById(String(req.params.id));
        if (!deleted) {
          res.status(404).json({ error: 'Tour not found' });
          return;
        }
        res.json({ ok: true });
      } catch (err) {
        if (err instanceof TourDeleteConflictError) {
          res.status(409).json({ error: err.message });
          return;
        }
        console.error('Delete tour error:', err);
        res.status(500).json({ error: 'Failed to delete tour' });
      }
    });
  });

  app.post('/api/admin/upload', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminUploadHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      try {
        const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
        const category = (typeof req.body?.category === 'string' ? req.body.category : 'general') as MediaCategory;
        const altText = typeof req.body?.altText === 'string' ? req.body.altText.trim().slice(0, 180) : '';
        const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
        if (!match) {
          res.status(400).json({ error: 'Only PNG, JPEG, or WEBP base64 image uploads are supported' });
          return;
        }
        const buffer = Buffer.from(match[2], 'base64');
        if (buffer.length > 3 * 1024 * 1024) {
          res.status(400).json({ error: 'Image size must be 3 MB or less' });
          return;
        }
        const detectedExt = detectImageExtension(buffer);
        if (!detectedExt) {
          res.status(400).json({ error: 'Invalid image file signature' });
          return;
        }

        const filename = `${category}_${crypto.randomUUID()}.${detectedExt}`;
        const resolvedPath = path.resolve(UPLOADS_DIR, filename);
        if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
          res.status(400).json({ error: 'Invalid file path' });
          return;
        }
        fs.writeFileSync(resolvedPath, buffer);
        const finalUrl = `/uploads/${filename}`;
        const media = createMediaItem({
          filename,
          url: finalUrl,
          category,
          altText,
          sizeBytes: buffer.length,
        });
        res.status(201).json({ url: finalUrl, media });
      } catch (err) {
        console.error('Upload error:', err);
        res.status(500).json({ error: 'Failed to save uploaded image' });
      }
    });
  });

  app.get('/api/admin/media', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminMediaHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listMediaItems() });
    });
  });

  app.delete('/api/admin/media/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminMediaByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const removed = deleteMediaItemById(String(req.params.id));
      if (!removed) {
        res.status(404).json({ error: 'Media item not found' });
        return;
      }
      if (removed.url.startsWith('/uploads/')) {
        const candidate = path.resolve(UPLOADS_DIR, path.basename(removed.url));
        if (candidate.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(candidate)) {
          fs.unlinkSync(candidate);
        }
      }
      res.json({ ok: true });
    });
  });

  app.get('/api/admin/hotels', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminHotelsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listHotels(true) });
    });
  });

  app.post('/api/admin/hotels', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminHotelsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateHotelInput(req.body ?? {});
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const hotel = upsertHotel(validated.data);
      res.status(201).json({ hotel });
    });
  });

  app.put('/api/admin/hotels/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminHotelByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateHotelInput({ ...(req.body ?? {}), id: req.params.id });
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const hotel = upsertHotel(validated.data);
      res.json({ hotel });
    });
  });

  app.delete('/api/admin/hotels/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminHotelByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const deleted = deleteHotelById(String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: 'Hotel not found' });
        return;
      }
      res.json({ ok: true });
    });
  });

  app.get('/api/admin/offers', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminOffersHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listOffers(true) });
    });
  });

  app.post('/api/admin/offers', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminOffersHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateOfferInput(req.body ?? {});
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const offer = upsertOffer(validated.data);
      res.status(201).json({ offer });
    });
  });

  app.put('/api/admin/offers/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminOfferByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateOfferInput({ ...(req.body ?? {}), id: req.params.id });
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const offer = upsertOffer(validated.data);
      res.json({ offer });
    });
  });

  app.delete('/api/admin/offers/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminOfferByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const deleted = deleteOfferById(String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: 'Offer not found' });
        return;
      }
      res.json({ ok: true });
    });
  });

  app.get('/api/admin/news', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminNewsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listNews(true) });
    });
  });

  app.post('/api/admin/news', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminNewsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateNewsInput(req.body ?? {});
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const item = upsertNews(validated.data);
      res.status(201).json({ item });
    });
  });

  app.put('/api/admin/news/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminNewsByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateNewsInput({ ...(req.body ?? {}), id: req.params.id });
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const item = upsertNews(validated.data);
      res.json({ item });
    });
  });

  app.delete('/api/admin/news/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminNewsByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const deleted = deleteNewsById(String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: 'News item not found' });
        return;
      }
      res.json({ ok: true });
    });
  });

  app.get('/api/admin/bookings', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminBookingsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'no-store');
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const rawStatus = typeof req.query.status === 'string' ? req.query.status : '';
      const status = ['new', 'contacted', 'confirmed', 'cancelled'].includes(rawStatus)
        ? (rawStatus as BookingStatus)
        : '';
      res.json({ items: queryAdminBookings({ q, status }) });
    });
  });

  app.get('/api/admin/bookings/export', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminBookingsExportHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const rawStatus = typeof req.query.status === 'string' ? req.query.status : '';
      const status = ['new', 'contacted', 'confirmed', 'cancelled'].includes(rawStatus)
        ? (rawStatus as BookingStatus)
        : '';
      const items = queryAdminBookings({ q, status });

      const headers = [
        'Booking Code',
        'Status',
        'Customer Name',
        'Phone Number',
        'Customer Email',
        'Country',
        'Tour ID',
        'Hotel / Package',
        'Adults',
        'Children',
        'Total Travelers',
        'Departure Date',
        'Message',
        'Created At',
      ];

      const lines = [
        headers.map(escapeCsvCell).join(','),
        ...items.map((b) =>
          [
            b.bookingCode,
            b.status,
            b.customerName,
            b.phoneNumber,
            b.customerEmail || '',
            b.countrySnapshot,
            b.tourId,
            b.hotelSnapshot || b.tourTitleSnapshot,
            b.adultsCount,
            b.childrenCount,
            b.travelersCount,
            b.departureDate,
            b.message,
            b.createdAt,
          ]
            .map(escapeCsvCell)
            .join(',')
        ),
      ];

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="imperiya-bookings.csv"');
      res.send('\uFEFF' + lines.join('\r\n'));
    });
  });

  app.patch('/api/admin/bookings/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminBookingByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const status = req.body?.status;
      if (!['new', 'contacted', 'confirmed', 'cancelled'].includes(status)) {
        res.status(400).json({ error: 'Invalid booking status' });
        return;
      }
      const ok = updateBookingStatus(String(req.params.id), status as BookingStatus);
      if (!ok) {
        res.status(404).json({ error: 'Booking not found' });
        return;
      }
      res.json({ ok: true });
    });
  });

  app.get('/api/admin/reviews', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminReviewsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ items: listReviews(false) });
    });
  });

  app.post('/api/admin/reviews', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminReviewsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateReviewInput(req.body ?? {}, { isAdmin: true });
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const review = createReviewRecord(validated.data);
      res.status(201).json({ review });
    });
  });

  app.put('/api/admin/reviews/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminReviewByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateReviewInput(req.body ?? {}, { isAdmin: true });
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const updated = updateReviewRecord(String(req.params.id), validated.data);
      if (!updated) {
        res.status(404).json({ error: 'Review not found' });
        return;
      }
      res.json({ review: updated });
    });
  });

  app.patch('/api/admin/reviews/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminReviewByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const isApproved = Boolean(req.body?.isApproved);
      const ok = setReviewApproval(String(req.params.id), isApproved);
      if (!ok) {
        res.status(404).json({ error: 'Review not found' });
        return;
      }
      res.json({ ok: true });
    });
  });

  app.delete('/api/admin/reviews/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminReviewByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const ok = deleteReviewById(String(req.params.id));
      if (!ok) {
        res.status(404).json({ error: 'Review not found' });
        return;
      }
      res.json({ ok: true });
    });
  });

  app.put('/api/admin/site-settings', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminSiteSettingsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateSiteSettingsInput(req.body ?? {});
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const saved = saveSiteSettings(validated.data);
      res.json({ settings: saved });
    });
  });

  app.post('/api/admin/destinations', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminDestinationsHandler, req, res);
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateDestinationInput((req.body ?? {}) as Record<string, unknown>);
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const saved = upsertDestination(validated.data);
      res.status(201).json({ destination: saved });
    });
  });

  app.put('/api/admin/destinations/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminDestinationByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const validated = validateDestinationInput({
        ...((req.body ?? {}) as Record<string, unknown>),
        id: req.params.id,
      });
      if (!validated.ok || !validated.data) {
        res.status(400).json({ error: 'Validation failed', errors: validated.errors });
        return;
      }
      const saved = upsertDestination(validated.data);
      res.json({ destination: saved });
    });
  });

  app.delete('/api/admin/destinations/:id', async (req, res) => {
    const mode = await getBackendStorageMode();
    if (mode === 'supabase') {
      await runVercelBridge(vercelAdminDestinationByIdHandler, req, res, { id: String(req.params.id) });
      return;
    }
    if (mode === 'unconfigured') {
      sendUnconfiguredStorageResponse(res);
      return;
    }
    requireAdmin(req, res, () => {
      const ok = deleteDestination(String(req.params.id));
      if (!ok) {
        res.status(404).json({ error: 'Destination not found' });
        return;
      }
      res.json({ ok: true });
    });
  });

  // Deliverable: Full Project Source ZIP Export
  const handleExportZip = async (_req: express.Request, res: express.Response) => {
    try {
      const zip = new JSZip();
      const rootDir = path.resolve('.');
      const ignoredDirsEverywhere = new Set([
        'node_modules',
        '.git',
        'dist',
        '.vercel',
        '.playwright-cli',
        'playwright-report',
        'test-results',
        '.aistudio',
        'IMPERIYA-TRAVEL-FINAL',
      ]);
      const ignoredRootDirs = new Set(['data', 'tmp', 'IMPERIYA-TRAVEL-FINAL']);
      const ignoredFiles = new Set(['imperiya.db', 'vercel.log', 'walkthrough.md']);

      function addDir(currentDir: string, zipFolder: JSZip) {
        const entries = fs.readdirSync(currentDir, { withFileTypes: true });
        for (const entry of entries) {
          if (ignoredDirsEverywhere.has(entry.name) || ignoredFiles.has(entry.name)) continue;
          if (entry.name === '.env' || (entry.name.startsWith('.env.') && entry.name !== '.env.example')) {
            continue;
          }
          if (currentDir === rootDir && ignoredRootDirs.has(entry.name)) continue;
          if (
            entry.name.endsWith('.zip') ||
            entry.name.endsWith('.pem') ||
            entry.name.endsWith('.key') ||
            entry.name.endsWith('.db') ||
            entry.name.endsWith('.db-wal') ||
            entry.name.endsWith('.db-shm')
          ) {
            continue;
          }
          const fullPath = path.join(currentDir, entry.name);
          if (entry.isDirectory()) {
            const sub = zipFolder.folder(entry.name);
            if (sub) addDir(fullPath, sub);
          } else if (entry.isFile()) {
            const content = fs.readFileSync(fullPath);
            zipFolder.file(entry.name, content, { unixPermissions: '644' });
          }
        }
      }

      addDir(rootDir, zip);
      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        platform: 'UNIX',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="IMPERIYA-TRAVEL-FINAL.zip"'
      );
      res.send(buffer);
    } catch (err) {
      console.error('ZIP export failed:', err);
      res.status(500).json({ error: 'Failed to generate project ZIP archive' });
    }
  };

  app.get('/api/export-zip', handleExportZip);
  app.get('/IMPERIYA-TRAVEL-FINAL.zip', handleExportZip);
  app.get('/IMPERIYA-TRAVEL-FULL-SOURCE.zip', handleExportZip);

  // Raw Folder & Individual File Export (No ZIP)
  const ROOT_EXPORT_FILES = new Set([
    'package.json',
    'package-lock.json',
    'bun.lock',
    'server.ts',
    'index.html',
    'vite.config.ts',
    'tsconfig.json',
    'vercel.json',
    'metadata.json',
    '.gitignore',
    '.env.example',
    '.github/workflows/deploy-pages.yml',
    'README.md',
    'DEPLOYMENT.md',
    'SEO_AND_GOOGLE_SETUP.md',
  ]);

  function isAllowedExportPath(relPath: string): boolean {
    if (!relPath || relPath.includes('\0') || relPath.includes('\\') || relPath.startsWith('/')) {
      return false;
    }
    const normalized = path.posix.normalize(relPath);
    if (normalized.startsWith('..') || normalized === '.') return false;
    if (ROOT_EXPORT_FILES.has(normalized)) return true;
    if (normalized === 'database/schema.sql') return true;
    if (
      normalized.startsWith('src/') ||
      normalized.startsWith('public/') ||
      normalized.startsWith('supabase/') ||
      normalized.startsWith('api/')
    ) {
      return !normalized.split('/').some((seg) => seg === '.git' || seg === 'node_modules');
    }
    return false;
  }

  function collectFolderFiles(relFolder: string): Array<{ path: string; name: string; size: number }> {
    const workspaceReal = fs.realpathSync(path.resolve('.'));
    const results: Array<{ path: string; name: string; size: number }> = [];

    if (relFolder === 'root') {
      for (const fileName of Array.from(ROOT_EXPORT_FILES)) {
        const full = path.join(workspaceReal, fileName);
        if (fs.existsSync(full) && fs.statSync(full).isFile()) {
          results.push({ path: fileName, name: fileName, size: fs.statSync(full).size });
        }
      }
      return results.sort((a, b) => a.path.localeCompare(b.path));
    }

    if (!['src', 'api', 'supabase', 'public', 'database'].includes(relFolder)) {
      return results;
    }

    const baseDir = path.join(workspaceReal, relFolder);
    if (!fs.existsSync(baseDir)) return results;

    function walk(dir: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const rel = path.relative(workspaceReal, fullPath).split(path.sep).join('/');
        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile() && isAllowedExportPath(rel)) {
          results.push({
            path: rel,
            name: entry.name,
            size: fs.statSync(fullPath).size,
          });
        }
      }
    }

    walk(baseDir);
    return results.sort((a, b) => a.path.localeCompare(b.path));
  }

  app.get('/api/export-manifest', (req, res) => {
    const folder = typeof req.query.folder === 'string' ? req.query.folder.trim() : 'src';
    if (!['src', 'api', 'supabase', 'public', 'database', 'root'].includes(folder)) {
      res.status(400).json({ error: 'Unsupported export folder' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ folder, files: collectFolderFiles(folder) });
  });

  app.get('/api/export-file', (req, res) => {
    try {
      const rawPath = typeof req.query.path === 'string' ? req.query.path.trim() : '';
      if (!isAllowedExportPath(rawPath)) {
        res.status(403).json({ error: 'File path is not allowed for export' });
        return;
      }
      const workspaceReal = fs.realpathSync(path.resolve('.'));
      const candidate = path.resolve(workspaceReal, rawPath);
      if (!fs.existsSync(candidate)) {
        res.status(404).json({ error: 'File not found' });
        return;
      }
      const realTarget = fs.realpathSync(candidate);
      if (!realTarget.startsWith(workspaceReal + path.sep) || !fs.statSync(realTarget).isFile()) {
        res.status(403).json({ error: 'Invalid file target' });
        return;
      }
      const buf = fs.readFileSync(realTarget);
      const baseName = path.basename(realTarget).replace(/["\r\n]/g, '_');
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', `attachment; filename="${baseName}"`);
      res.send(buf);
    } catch (err) {
      console.error('Raw file export error:', err);
      res.status(500).json({ error: 'Failed to export file' });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ error: 'API route not found' });
  });

  // Vite / Static Frontend
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.ENABLE_HMR === 'true' ? undefined : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IMPERIYA TRAVEL.UZ server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
