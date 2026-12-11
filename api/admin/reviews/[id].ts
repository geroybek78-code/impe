import { mapSupabaseReviewRow } from '../../../src/shared/mappers.ts';
import { validateReviewInput } from '../../../src/shared/validation.ts';
import { requireVercelAdmin } from '../../_lib/auth.ts';
import { setNoStore } from '../../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!id) return res.status(400).json({ error: 'Review ID is required' });

  if (req.method === 'PUT') {
    const validated = validateReviewInput((req.body || {}) as Record<string, unknown>, {
      isAdmin: true,
    });
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const { data, error } = await supabase
      .from('reviews')
      .update({
        booking_code: validated.data.bookingCode,
        tour_id: validated.data.tourId,
        author_name: validated.data.authorName,
        rating: validated.data.rating,
        comment: validated.data.comment,
        photo_url: validated.data.photoUrl || null,
        destination_note: validated.data.destinationNote || null,
        is_approved: validated.data.isApproved,
      })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) return res.status(500).json({ error: error.message });
    if (!data) return res.status(404).json({ error: 'Review not found' });
    return res.status(200).json({ review: mapSupabaseReviewRow(data as Record<string, unknown>) });
  }

  if (req.method === 'PATCH') {
    const body = (req.body || {}) as Record<string, unknown>;
    const isApproved = Boolean(body.isApproved);
    const { error, count } = await supabase
      .from('reviews')
      .update({ is_approved: isApproved }, { count: 'exact' })
      .eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    if (!count) return res.status(404).json({ error: 'Review not found' });
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    const { error, count } = await supabase
      .from('reviews')
      .delete({ count: 'exact' })
      .eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    if (!count) return res.status(404).json({ error: 'Review not found' });
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
