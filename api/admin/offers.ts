import { mapOfferToSupabaseRow, mapSupabaseOfferRow } from '../../src/shared/mappers.ts';
import { validateOfferInput } from '../../src/shared/validation.ts';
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
      .from('offers')
      .select('*')
      .order('updated_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({
      items: (data || []).map((row) => mapSupabaseOfferRow(row as Record<string, unknown>)),
    });
  }

  if (req.method === 'POST') {
    const validated = validateOfferInput((req.body || {}) as Record<string, unknown>);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const { data, error } = await supabase
      .from('offers')
      .upsert(mapOfferToSupabaseRow(validated.data), { onConflict: 'id' })
      .select('*')
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({ offer: mapSupabaseOfferRow(data as Record<string, unknown>) });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
