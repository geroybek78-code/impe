import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { VercelResponse } from './types.ts';

let cachedClient: SupabaseClient | null = null;

export function getStorageBucketName(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'images';
}

export function getSupabaseServiceClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey || url.includes('YOUR_') || serviceKey.includes('YOUR_')) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

export function setNoStore(res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
}

export function isSupabaseMissingTableError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = String(error.code || '').toUpperCase();
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache') ||
    (msg.includes('relation') && msg.includes('does not exist'))
  );
}

export function sendSupabaseQueryError(
  res: VercelResponse,
  error: { code?: string; message?: string },
  context = 'Database query failed'
) {
  if (isSupabaseMissingTableError(error)) {
    return res.status(503).json({
      error:
        'Supabase database schema is not initialized yet. Run supabase/migrations/001_initial_schema.sql through 005_admin_passcode_config.sql in the Supabase SQL Editor.',
      schemaReady: false,
      detail: error.message || '',
    });
  }
  return res.status(500).json({ error: `${context}: ${error.message || 'Unknown error'}` });
}
