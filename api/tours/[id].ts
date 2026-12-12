import { extractTourIdPrefix, findSeedTourByIdOrSlug } from '../../src/shared/catalog.ts';
import { mapSupabaseTourRow } from '../../src/shared/mappers.ts';
import {
  getSupabaseServiceClient,
  isSupabaseMissingTableError,
  sendSupabaseQueryError,
  setNoStore,
} from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
  if (!rawId) {
    return res.status(400).json({ error: 'Tour identifier is required' });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    const found = findSeedTourByIdOrSlug(rawId);
    if (!found) return res.status(404).json({ error: 'Tour not found' });
    return res.status(200).json({ tour: found, fallback: true });
  }

  const safeSlug = rawId.replace(/[^a-zA-Z0-9-_]/g, '');
  const safeUpper = rawId.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const prefixId = extractTourIdPrefix(rawId);

  let { data, error } = await supabase
    .from('tours')
    .select('*')
    .or(`slug.eq.${safeSlug},id.eq.${safeUpper}`)
    .eq('is_available', true)
    .eq('publication_status', 'published')
    .maybeSingle();

  if (!error && !data && prefixId && prefixId !== safeUpper) {
    const prefixRes = await supabase
      .from('tours')
      .select('*')
      .eq('id', prefixId)
      .eq('is_available', true)
      .eq('publication_status', 'published')
      .maybeSingle();
    data = prefixRes.data;
    error = prefixRes.error;
  }

  if (error) {
    if (isSupabaseMissingTableError(error)) {
      const found = findSeedTourByIdOrSlug(rawId);
      if (!found) return res.status(404).json({ error: 'Tour not found' });
      return res.status(200).json({ tour: found, fallback: true });
    }
    return sendSupabaseQueryError(res, error, 'Failed to load tour');
  }
  if (!data) {
    const fallback = findSeedTourByIdOrSlug(rawId);
    if (fallback) return res.status(200).json({ tour: fallback, fallback: true });
    return res.status(404).json({ error: 'Tour not found' });
  }

  return res.status(200).json({ tour: mapSupabaseTourRow(data as Record<string, unknown>) });
}
