import { mapNewsToSupabaseRow, mapSupabaseNewsRow } from '../../src/shared/mappers.ts';
import { validateNewsInput } from '../../src/shared/validation.ts';
import { requireVercelAdmin } from '../_lib/auth.ts';
import { sendSupabaseQueryError, setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('published_at', { ascending: false });
    if (error) return sendSupabaseQueryError(res, error, 'Failed to load news');
    return res.status(200).json({
      items: (data || []).map((row) => mapSupabaseNewsRow(row as Record<string, unknown>)),
    });
  }

  if (req.method === 'POST') {
    const validated = validateNewsInput((req.body || {}) as Record<string, unknown>);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const { data, error } = await supabase
      .from('news')
      .upsert(mapNewsToSupabaseRow(validated.data), { onConflict: 'id' })
      .select('*')
      .single();
    if (error) return sendSupabaseQueryError(res, error, 'Failed to save news');
    return res.status(201).json({ item: mapSupabaseNewsRow(data as Record<string, unknown>) });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
