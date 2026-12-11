import { mapOfferToSupabaseRow, mapSupabaseOfferRow } from '../../../src/shared/mappers.ts';
import { validateOfferInput } from '../../../src/shared/validation.ts';
import { requireVercelAdmin } from '../../_lib/auth.ts';
import { setNoStore } from '../../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!id) return res.status(400).json({ error: 'Offer ID is required' });

  if (req.method === 'PUT') {
    const validated = validateOfferInput({ ...((req.body || {}) as Record<string, unknown>), id });
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const { data, error } = await supabase
      .from('offers')
      .upsert(mapOfferToSupabaseRow(validated.data), { onConflict: 'id' })
      .select('*')
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ offer: mapSupabaseOfferRow(data as Record<string, unknown>) });
  }

  if (req.method === 'DELETE') {
    const { error, count } = await supabase
      .from('offers')
      .delete({ count: 'exact' })
      .eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    if (!count) return res.status(404).json({ error: 'Offer not found' });
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
