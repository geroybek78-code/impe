import crypto from 'node:crypto';
import {
  enforceSharedRateLimit,
  generateBookingCredentials,
  getClientIp,
  maskPersonName,
} from '../src/shared/rateLimit.ts';
import { validateBookingInput } from '../src/shared/validation.ts';
import { getSupabaseServiceClient, setNoStore } from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const supabase = getSupabaseServiceClient();
  if (!supabase) return res.status(503).json({ error: 'Supabase database is not configured' });

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = getClientIp(req.headers);
  const rate = await enforceSharedRateLimit(supabase, {
    bucket: 'booking-submit',
    key: ip,
    limit: 10,
    windowMs: 15 * 60_000,
  });
  if (!rate.available) {
    return res.status(503).json({
      error: 'Shared security rate limiter is temporarily unavailable. Ensure database migration 004 has been applied.',
    });
  }
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      error: 'Too many booking requests. Please wait a few minutes before trying again.',
    });
  }

  const check = validateBookingInput((req.body || {}) as Record<string, unknown>);
  if (!check.ok || !check.data) {
    return res.status(400).json({ error: 'Validation failed', errors: check.errors });
  }

  const { data: tour, error: tourErr } = await supabase
    .from('tours')
    .select('id,country,destination,hotel_name,is_available,publication_status')
    .eq('id', check.data.tourId)
    .maybeSingle();

  if (tourErr) return res.status(500).json({ error: tourErr.message });

  if (!tour || tour.is_available === false || tour.publication_status === 'draft') {
    return res.status(404).json({ error: 'Selected tour is not available' });
  }

  const countrySnapshot = tour.country || check.data.countrySnapshot || '';
  const hotelSnapshot = tour.hotel_name || check.data.hotelSnapshot || '';
  const titleSnapshot = `${tour.id} · ${tour.hotel_name} (${tour.destination}, ${tour.country})`;

  const {
    bookingCode,
    confirmationToken,
    confirmationTokenHash,
    confirmationTokenExpiresAt,
  } = generateBookingCredentials();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  const { error } = await supabase.from('bookings').insert({
    id,
    booking_code: bookingCode,
    confirmation_token_hash: confirmationTokenHash,
    confirmation_token_expires_at: confirmationTokenExpiresAt,
    tour_id: tour.id,
    country_snapshot: countrySnapshot,
    hotel_snapshot: hotelSnapshot,
    tour_title_snapshot: titleSnapshot,
    customer_name: check.data.customerName,
    phone_number: check.data.phoneNumber,
    customer_email: check.data.customerEmail,
    adults_count: check.data.adultsCount,
    children_count: check.data.childrenCount,
    travelers_count: check.data.travelersCount,
    departure_date: check.data.departureDate,
    message: check.data.message,
    status: 'new',
    created_at: createdAt,
  });

  if (error) return res.status(500).json({ error: error.message });

  res.status(201).json({
    booking: {
      bookingCode,
      confirmationToken,
      confirmationTokenExpiresAt,
      tourId: tour.id,
      countrySnapshot,
      hotelSnapshot,
      tourTitleSnapshot: titleSnapshot,
      customerNameMasked: maskPersonName(check.data.customerName),
      adultsCount: check.data.adultsCount,
      childrenCount: check.data.childrenCount,
      travelersCount: check.data.travelersCount,
      departureDate: check.data.departureDate,
      status: 'new',
      createdAt,
    },
  });
}
