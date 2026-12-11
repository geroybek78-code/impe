import crypto from 'node:crypto';
import { mapSupabaseReviewRow } from '../../src/shared/mappers.ts';
import { validateReviewInput } from '../../src/shared/validation.ts';
import { requireVercelAdmin } from '../_lib/auth.ts';
import { setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({
      items: (data || []).map((row) => mapSupabaseReviewRow(row as Record<string, unknown>)),
    });
  }

  if (req.method === 'POST') {
    const validated = validateReviewInput((req.body || {}) as Record<string, unknown>, {
      isAdmin: true,
    });
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const id = crypto.randomUUID();
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        id,
        booking_code: validated.data.bookingCode,
        tour_id: validated.data.tourId,
        author_name: validated.data.authorName,
        rating: validated.data.rating,
        comment: validated.data.comment,
        photo_url: validated.data.photoUrl || null,
        destination_note: validated.data.destinationNote || null,
        is_approved: validated.data.isApproved,
        created_at: new Date().toISOString(),
      })
      .select('*')
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({
      review: mapSupabaseReviewRow(data as Record<string, unknown>),
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
