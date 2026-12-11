import { mapSupabaseTourRow, mapTourToSupabaseRow } from '../../../src/shared/mappers.ts';
import { validateTourInput } from '../../../src/shared/validation.ts';
import { requireVercelAdmin } from '../../_lib/auth.ts';
import { setNoStore } from '../../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!id) return res.status(400).json({ error: 'Tour ID is required' });

  if (req.method === 'PUT') {
    const validated = validateTourInput({ ...((req.body || {}) as Record<string, unknown>), id });
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const row = mapTourToSupabaseRow(validated.data);
    const { data, error } = await supabase
      .from('tours')
      .upsert(row, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ tour: mapSupabaseTourRow(data as Record<string, unknown>) });
  }

  if (req.method === 'DELETE') {
    const { error, count } = await supabase
      .from('tours')
      .delete({ count: 'exact' })
      .eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    if (!count) return res.status(404).json({ error: 'Tour not found' });
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
