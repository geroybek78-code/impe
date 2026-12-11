import crypto from 'node:crypto';
import { mapSupabaseReviewRow } from '../src/shared/mappers.ts';
import { enforceSharedRateLimit, getClientIp } from '../src/shared/rateLimit.ts';
import { validateReviewInput } from '../src/shared/validation.ts';
import {
  getSupabaseServiceClient,
  isSupabaseMissingTableError,
  sendSupabaseQueryError,
  setNoStore,
} from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const supabase = getSupabaseServiceClient();

  if (req.method === 'GET') {
    if (!supabase) {
      return res.status(200).json({ items: [], fallback: true });
    }
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('is_approved', true)
      .order('created_at', { ascending: false });
    if (error) {
      if (isSupabaseMissingTableError(error)) {
        return res.status(200).json({ items: [], fallback: true });
      }
      return sendSupabaseQueryError(res, error, 'Failed to load reviews');
    }
    return res.status(200).json({
      items: (data || []).map((row) => mapSupabaseReviewRow(row as Record<string, unknown>)),
    });
  }

  if (!supabase) return res.status(503).json({ error: 'Supabase database is not configured' });

  if (req.method === 'POST') {
    const ip = getClientIp(req.headers);
    const rate = await enforceSharedRateLimit(supabase, {
      bucket: 'review-submit',
      key: ip,
      limit: 6,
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
        error: 'Too many review submissions. Please wait a few minutes.',
      });
    }

    const check = validateReviewInput((req.body || {}) as Record<string, unknown>, { isAdmin: false });
    if (!check.ok || !check.data) {
      return res.status(400).json({ error: 'Validation failed', errors: check.errors });
    }
    const { data: booking, error: bookingErr } = await supabase
      .from('bookings')
      .select('booking_code,tour_id')
      .eq('booking_code', check.data.bookingCode)
      .maybeSingle();

    if (bookingErr) return sendSupabaseQueryError(res, bookingErr, 'Failed to verify booking');

    if (!booking) {
      return res.status(404).json({
        error: 'Booking code not found. Only verified travelers with a booking reference can submit a review.',
      });
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        id,
        booking_code: check.data.bookingCode,
        tour_id: booking.tour_id,
        author_name: check.data.authorName,
        rating: check.data.rating,
        comment: check.data.comment,
        is_approved: false,
        created_at: createdAt,
      })
      .select('*')
      .single();
    if (error) return sendSupabaseQueryError(res, error, 'Failed to save review');

    return res.status(201).json({
      review: mapSupabaseReviewRow(data as Record<string, unknown>),
      message: 'Review submitted for administrator verification.',
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
