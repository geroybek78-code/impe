import { getSupabaseServiceClient, setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const client = getSupabaseServiceClient();
  const supabaseReady = Boolean(client);
  const envPass = Boolean(process.env.ADMIN_PASSCODE?.trim());
  let hasDbPasscode = false;
  let supabaseSchemaReady = false;

  if (client) {
    const [toursRes, settingsRes, mediaRes, cfgRes] = await Promise.all([
      client.from('tours').select('id').limit(1),
      client.from('website_settings').select('id').limit(1),
      client.from('media').select('id').limit(1),
      client
        .from('admin_config')
        .select('value')
        .eq('key', 'admin_password_hash')
        .maybeSingle(),
    ]);
    supabaseSchemaReady = !toursRes.error && !settingsRes.error && !mediaRes.error;
    hasDbPasscode = Boolean(!cfgRes.error && cfgRes.data?.value);
  }

  res.status(200).json({
    configured: envPass || hasDbPasscode,
    envOverride: envPass,
    supabaseAuthEnabled: supabaseReady,
    supabaseSchemaReady,
    storageMode: supabaseReady ? 'supabase' : 'unconfigured',
  });
}
