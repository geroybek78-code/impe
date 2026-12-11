import { mapSupabaseSettingsRow } from '../../src/shared/mappers.ts';
import { validateSiteSettingsInput } from '../../src/shared/validation.ts';
import { requireVercelAdmin } from '../_lib/auth.ts';
import { setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'PUT') return res.status(405).json({ error: 'Method not allowed' });

  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const validated = validateSiteSettingsInput((req.body || {}) as Record<string, unknown>);
  if (!validated.ok || !validated.data) {
    return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('website_settings')
    .upsert(
      {
        id: 'default',
        payload: validated.data,
        updated_at: now,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error) return res.status(500).json({ error: error.message });

  res.status(200).json({
    settings: mapSupabaseSettingsRow(data as Record<string, unknown>),
  });
}
