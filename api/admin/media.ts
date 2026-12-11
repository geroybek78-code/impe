import { mapSupabaseMediaRow } from '../../src/shared/mappers.ts';
import { requireVercelAdmin } from '../_lib/auth.ts';
import { setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const { data, error } = await supabase
    .from('media')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });

  res.status(200).json({
    items: (data || []).map((row) => mapSupabaseMediaRow(row as Record<string, unknown>)),
  });
}
