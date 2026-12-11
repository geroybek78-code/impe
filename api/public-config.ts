import { mapSupabaseSettingsRow } from '../src/shared/mappers.ts';
import { DEFAULT_SITE_SETTINGS } from '../src/shared/validation.ts';
import {
  getSupabaseServiceClient,
  isSupabaseMissingTableError,
  setNoStore,
} from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

function buildPublicConfigResponse(settings = DEFAULT_SITE_SETTINGS) {
  const telegramHandle = settings.telegramUrl
    .replace(/^https?:\/\/t\.me\//i, '')
    .replace(/^@/, '');

  return {
    whatsappNumber: settings.whatsappNumber || process.env.WHATSAPP_NUMBER?.trim() || '',
    telegramUsername:
      telegramHandle || process.env.TELEGRAM_USERNAME?.trim() || 'Imperialtravel_Andijon',
    telegramUrl: settings.telegramUrl,
    phoneDisplay: settings.phoneDisplay,
    phoneHref: settings.phoneHref,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return res.status(200).json(buildPublicConfigResponse(DEFAULT_SITE_SETTINGS));
  }

  const { data, error } = await supabase
    .from('website_settings')
    .select('*')
    .eq('id', 'default')
    .maybeSingle();

  if (error) {
    if (isSupabaseMissingTableError(error)) {
      return res.status(200).json(buildPublicConfigResponse(DEFAULT_SITE_SETTINGS));
    }
    return res.status(500).json({ error: `Failed to load public config: ${error.message}` });
  }

  const settings = mapSupabaseSettingsRow((data as Record<string, unknown> | null) ?? null);
  return res.status(200).json(buildPublicConfigResponse(settings));
}
