import { requireVercelAdmin } from '../../_lib/auth.ts';
import {
  getStorageBucketName,
  sendSupabaseQueryError,
  setNoStore,
} from '../../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../../_lib/types.ts';

function resolveObjectPath(
  existing: Record<string, unknown>,
  bucket: string
): string | null {
  if (typeof existing.storage_path === 'string' && existing.storage_path.trim()) {
    return existing.storage_path.trim().replace(/^\/+/, '');
  }
  const url = String(existing.url || '');
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx !== -1) {
    const rawPath = url.slice(idx + marker.length).split(/[?#]/)[0];
    if (rawPath) {
      return decodeURIComponent(rawPath).replace(/^\/+/, '');
    }
  }
  const category = typeof existing.category === 'string' ? existing.category.trim() : 'general';
  const filename = typeof existing.filename === 'string' ? existing.filename.trim() : '';
  return filename ? `${category}/${filename}` : null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!id) return res.status(400).json({ error: 'Media ID is required' });

  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let { data: existing, error: fetchErr } = await supabase
    .from('media')
    .select('id,filename,category,url,storage_path,bucket')
    .eq('id', id)
    .maybeSingle();

  if (
    fetchErr &&
    (fetchErr.message?.includes('storage_path') || fetchErr.message?.includes('bucket'))
  ) {
    const fallback = await supabase
      .from('media')
      .select('id,filename,category,url')
      .eq('id', id)
      .maybeSingle();
    existing = fallback.data as typeof existing;
    fetchErr = fallback.error;
  }

  if (fetchErr) {
    return sendSupabaseQueryError(res, fetchErr, 'Failed to look up media record');
  }

  if (!existing) {
    return res.status(404).json({ error: 'Media item not found' });
  }

  const bucket =
    typeof existing.bucket === 'string' && existing.bucket.trim()
      ? existing.bucket.trim()
      : getStorageBucketName();
  const objectPath = resolveObjectPath(existing as Record<string, unknown>, bucket);

  if (objectPath) {
    const { error: storageErr } = await supabase.storage.from(bucket).remove([objectPath]);
    if (storageErr) {
      const msg = String(storageErr.message || '').toLowerCase();
      const alreadyMissing = msg.includes('not found') || msg.includes('nosuchkey');
      if (!alreadyMissing) {
        return res.status(500).json({
          error: `Failed to remove image from Supabase Storage: ${storageErr.message}`,
        });
      }
    }
  }

  const { error: deleteErr } = await supabase.from('media').delete().eq('id', id);
  if (deleteErr) return sendSupabaseQueryError(res, deleteErr, 'Failed to delete media record');

  return res.status(200).json({ ok: true });
}
