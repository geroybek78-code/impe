import { mapNewsToSupabaseRow, mapSupabaseNewsRow } from '../../../src/shared/mappers.ts';
import { validateNewsInput } from '../../../src/shared/validation.ts';
import { requireVercelAdmin } from '../../_lib/auth.ts';
import { sendSupabaseQueryError, setNoStore } from '../../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!id) return res.status(400).json({ error: 'News ID is required' });

  if (req.method === 'PUT') {
    const validated = validateNewsInput({ ...((req.body || {}) as Record<string, unknown>), id });
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const { data, error } = await supabase
      .from('news')
      .upsert(mapNewsToSupabaseRow(validated.data), { onConflict: 'id' })
      .select('*')
      .single();
    if (error) return sendSupabaseQueryError(res, error, 'Failed to update news');
    return res.status(200).json({ item: mapSupabaseNewsRow(data as Record<string, unknown>) });
  }

  if (req.method === 'DELETE') {
    const { error, count } = await supabase
      .from('news')
      .delete({ count: 'exact' })
      .eq('id', id);
    if (error) return sendSupabaseQueryError(res, error, 'Failed to delete news');
    if (!count) return res.status(404).json({ error: 'News item not found' });
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
