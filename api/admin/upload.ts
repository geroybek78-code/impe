import crypto from 'node:crypto';
import { mapSupabaseMediaRow } from '../../src/shared/mappers.ts';
import type { MediaCategory } from '../../src/shared/types.ts';
import { detectImageExtension, requireVercelAdmin } from '../_lib/auth.ts';
import {
  getStorageBucketName,
  isSupabaseMissingTableError,
  setNoStore,
} from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

const VALID_CATEGORIES = new Set<string>([
  'tour',
  'hotel',
  'destination',
  'offer',
  'brand',
  'site',
  'general',
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase, userId } = admin;

  const body = (req.body || {}) as Record<string, unknown>;
  const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
  const rawCat = typeof body.category === 'string' ? body.category.trim() : 'general';
  const category = (VALID_CATEGORIES.has(rawCat) ? rawCat : 'general') as MediaCategory;
  const altText = typeof body.altText === 'string' ? body.altText.trim().slice(0, 180) : '';

  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    return res.status(400).json({
      error: 'Only PNG, JPEG, or WEBP base64 image uploads are supported',
    });
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 3 * 1024 * 1024) {
    return res.status(400).json({ error: 'Image size must be 3 MB or less' });
  }

  const detectedExt = detectImageExtension(buffer);
  if (!detectedExt) {
    return res.status(400).json({ error: 'Invalid image file signature' });
  }

  const filename = `${category}_${crypto.randomUUID()}.${detectedExt}`;
  const mimeType =
    detectedExt === 'png' ? 'image/png' : detectedExt === 'webp' ? 'image/webp' : 'image/jpeg';

  const bucket = getStorageBucketName();
  const objectPath = `${category}/${filename}`;

  const { error: uploadErr } = await supabase.storage.from(bucket).upload(objectPath, buffer, {
    contentType: mimeType,
    cacheControl: '31536000',
    upsert: false,
  });

  if (uploadErr) {
    return res.status(500).json({ error: `Supabase Storage upload failed: ${uploadErr.message}` });
  }

  const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  const publicUrl = pubData?.publicUrl || '';
  if (!publicUrl) {
    await supabase.storage.from(bucket).remove([objectPath]).catch(() => undefined);
    return res.status(500).json({ error: 'Failed to resolve public URL from Supabase Storage' });
  }

  const basePayload = {
    id: crypto.randomUUID(),
    filename,
    url: publicUrl,
    category,
    alt_text: altText,
    size_bytes: buffer.length,
    uploaded_by: userId,
  };

  let { data: mediaRow, error: dbErr } = await supabase
    .from('media')
    .insert({
      ...basePayload,
      storage_path: objectPath,
      bucket,
    })
    .select('*')
    .single();

  if (
    dbErr &&
    (dbErr.message?.includes('storage_path') || dbErr.message?.includes('bucket'))
  ) {
    const fallback = await supabase.from('media').insert(basePayload).select('*').single();
    mediaRow = fallback.data;
    dbErr = fallback.error;
  }

  if (dbErr || !mediaRow) {
    await supabase.storage.from(bucket).remove([objectPath]).catch(() => undefined);
    if (isSupabaseMissingTableError(dbErr)) {
      return res.status(503).json({
        error:
          'Supabase database schema is not initialized yet. Run migrations 001–004 in the Supabase SQL Editor.',
        schemaReady: false,
      });
    }
    return res.status(500).json({
      error: `Failed to save media record: ${dbErr?.message || 'Unknown error'}`,
    });
  }

  return res.status(201).json({
    url: publicUrl,
    media: mapSupabaseMediaRow(mediaRow as Record<string, unknown>),
  });
}
