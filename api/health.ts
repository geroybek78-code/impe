import { getStorageBucketName, getSupabaseServiceClient, setNoStore } from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const client = getSupabaseServiceClient();
  const supabaseConfigured = Boolean(client);
  let supabaseSchemaReady = false;

  if (client) {
    const [toursRes, newsRes, settingsRes, mediaRes] = await Promise.all([
      client.from('tours').select('id').limit(1),
      client.from('news').select('id').limit(1),
      client.from('website_settings').select('id').limit(1),
      client.from('media').select('id').limit(1),
    ]);
    supabaseSchemaReady =
      !toursRes.error && !newsRes.error && !settingsRes.error && !mediaRes.error;
  }

  res.status(200).json({
    ok: true,
    service: 'IMPERIYA TRAVEL.UZ',
    storageMode: supabaseConfigured ? 'supabase' : 'unconfigured',
    supabaseConfigured,
    supabaseSchemaReady,
    storageBucket: getStorageBucketName(),
    timestamp: new Date().toISOString(),
  });
}
