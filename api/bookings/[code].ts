import {
  checkRateLimit,
  getClientIp,
  maskPersonName,
  verifyConfirmationTokenHash,
} from '../../src/shared/rateLimit.ts';
import { getSupabaseServiceClient, setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = getClientIp(req.headers);
  const rate = checkRateLimit('booking-lookup', ip, 30, 10 * 60_000);
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      error: 'Too many confirmation lookup attempts. Please wait a few minutes.',
    });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return res.status(503).json({ error: 'Supabase not configured' });
  }

  const code = typeof req.query.code === 'string' ? req.query.code.trim().toUpperCase() : '';
  if (!/^BK-[A-Z0-9]{4,16}$/.test(code)) {
    return res.status(400).json({ error: 'Invalid booking reference format' });
  }

  const rawHeaderToken = req.headers['x-booking-token'];
  const token =
    (typeof req.query.token === 'string' ? req.query.token.trim() : '') ||
    (typeof rawHeaderToken === 'string' ? rawHeaderToken.trim() : '');

  if (!token) {
    return res.status(403).json({
      error: 'Booking confirmation token is required to view details.',
    });
  }

  const { data, error } = await supabase
    .from('bookings')
    .select(
      'booking_code,confirmation_token_hash,tour_id,country_snapshot,hotel_snapshot,tour_title_snapshot,customer_name,adults_count,children_count,travelers_count,departure_date,status,created_at'
    )
    .eq('booking_code', code)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Booking confirmation not found' });

  const tokenHash =
    typeof data.confirmation_token_hash === 'string' ? data.confirmation_token_hash : '';
  if (!verifyConfirmationTokenHash(token, tokenHash)) {
    return res.status(403).json({ error: 'Invalid or missing booking confirmation token' });
  }

  return res.status(200).json({
    booking: {
      bookingCode: String(data.booking_code),
      tourId: String(data.tour_id),
      countrySnapshot: String(data.country_snapshot || ''),
      hotelSnapshot: String(data.hotel_snapshot || ''),
      tourTitleSnapshot: String(data.tour_title_snapshot || ''),
      customerNameMasked: maskPersonName(String(data.customer_name || '')),
      adultsCount: Number(data.adults_count || 1),
      childrenCount: Number(data.children_count || 0),
      travelersCount: Number(data.travelers_count || 1),
      departureDate: String(data.departure_date || ''),
      status: String(data.status || 'new'),
      createdAt: String(data.created_at || ''),
    },
  });
}
