import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let serviceClient: SupabaseClient | null = null;
let cachedSchemaReady: boolean | null = null;
let lastSchemaCheckAt = 0;

export function getSupabaseStorageBucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'images';
}

export function isSupabaseServerConfigured(): boolean {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return Boolean(url && key && !url.includes('YOUR_') && !key.includes('YOUR_'));
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseServerConfigured()) return null;
  if (!serviceClient) {
    const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    serviceClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return serviceClient;
}

export async function isSupabaseSchemaReady(): Promise<boolean> {
  if (!isSupabaseServerConfigured()) return false;
  if (cachedSchemaReady === true) return true;
  const now = Date.now();
  if (cachedSchemaReady === false && now - lastSchemaCheckAt < 15_000) {
    return false;
  }
  const client = getSupabaseAdminClient();
  if (!client) return false;
  lastSchemaCheckAt = now;
  try {
    const [toursRes, newsRes] = await Promise.all([
      client.from('tours').select('id').limit(1),
      client.from('news').select('id').limit(1),
    ]);
    cachedSchemaReady = !toursRes.error && !newsRes.error;
  } catch {
    cachedSchemaReady = false;
  }
  return cachedSchemaReady;
}

export async function uploadImageToSupabaseStorage(
  buffer: Buffer,
  filename: string,
  mimeType: string,
  category = 'general'
): Promise<string | null> {
  const client = getSupabaseAdminClient();
  if (!client) return null;
  const bucket = getSupabaseStorageBucket();
  const objectPath = `${category}/${filename}`;
  const { error } = await client.storage.from(bucket).upload(objectPath, buffer, {
    contentType: mimeType,
    upsert: true,
  });
  if (error) {
    console.error('Supabase storage upload error:', error.message);
    return null;
  }
  const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
  return data.publicUrl || null;
}
