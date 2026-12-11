import { mapSupabaseSettingsRow } from '../src/shared/mappers.ts';
import { DEFAULT_SITE_SETTINGS } from '../src/shared/validation.ts';
import {
  getSupabaseServiceClient,
  isSupabaseMissingTableError,
  setNoStore,
} from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return res.status(200).json({ settings: DEFAULT_SITE_SETTINGS, fallback: true });
  }

  const { data, error } = await supabase
    .from('website_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();

  if (error) {
    if (isSupabaseMissingTableError(error)) {
      return res.status(200).json({ settings: DEFAULT_SITE_SETTINGS, fallback: true });
    }
    return res.status(500).json({ error: `Failed to load website settings: ${error.message}` });
  }

  return res.status(200).json({
    settings: mapSupabaseSettingsRow((data as Record<string, unknown> | null) ?? null),
  });
}
