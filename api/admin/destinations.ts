import { mapDestinationToSupabaseRow, mapSupabaseDestinationRow } from '../../src/shared/mappers.ts';
import { validateDestinationInput } from '../../src/shared/validation.ts';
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
      .from('destinations')
      .select('*')
      .order('country', { ascending: true })
      .order('city', { ascending: true });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({
      items: (data || []).map((row) => mapSupabaseDestinationRow(row as Record<string, unknown>)),
    });
  }

  if (req.method === 'POST') {
    const validated = validateDestinationInput((req.body || {}) as Record<string, unknown>);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const { data, error } = await supabase
      .from('destinations')
      .upsert(mapDestinationToSupabaseRow(validated.data), { onConflict: 'id' })
      .select('*')
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({
      destination: mapSupabaseDestinationRow(data as Record<string, unknown>),
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
