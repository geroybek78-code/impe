import { requireVercelAdmin } from '../../_lib/auth.ts';
import { setNoStore } from '../../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!id) return res.status(400).json({ error: 'Booking ID is required' });

  if (req.method !== 'PATCH') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const status = body.status;
  if (typeof status !== 'string' || !['new', 'contacted', 'confirmed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid booking status' });
  }

  const { error, count } = await supabase
    .from('bookings')
    .update({ status }, { count: 'exact' })
    .eq('id', id);
  if (error) return res.status(500).json({ error: error.message });
  if (!count) return res.status(404).json({ error: 'Booking not found' });

  res.status(200).json({ ok: true });
}
