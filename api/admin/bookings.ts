import { mapSupabaseBookingRow } from '../../src/shared/mappers.ts';
import { requireVercelAdmin } from '../_lib/auth.ts';
import { setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  let query = supabase
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });

  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  if (['new', 'contacted', 'confirmed', 'cancelled'].includes(status)) {
    query = query.eq('status', status);
  }
  const q = typeof req.query.q === 'string' ? req.query.q.trim().replace(/[,%().*\\]/g, ' ').slice(0, 80) : '';
  if (q.trim()) {
    query = query.or(
      `booking_code.ilike.%${q}%,customer_name.ilike.%${q}%,phone_number.ilike.%${q}%,customer_email.ilike.%${q}%,country_snapshot.ilike.%${q}%,tour_id.ilike.%${q}%`
    );
  }

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  res.status(200).json({
    items: (data || []).map((row) => mapSupabaseBookingRow(row as Record<string, unknown>)),
  });
}
