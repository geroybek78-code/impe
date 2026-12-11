import { getSeedDestinationsWithCounts } from '../src/shared/catalog.ts';
import { mapSupabaseDestinationRow } from '../src/shared/mappers.ts';
import {
  getSupabaseServiceClient,
  isSupabaseMissingTableError,
  sendSupabaseQueryError,
  setNoStore,
} from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return res.status(200).json({ items: getSeedDestinationsWithCounts(), fallback: true });
  }

  const [{ data, error }, { data: tourRows, error: toursError }] = await Promise.all([
    supabase
      .from('destinations')
      .select('*')
      .order('is_popular', { ascending: false })
      .order('country', { ascending: true })
      .order('city', { ascending: true }),
    supabase
      .from('tours')
      .select('country,destination,verification_status,is_available,publication_status')
      .eq('is_available', true)
      .eq('publication_status', 'published'),
  ]);

  if (error || toursError) {
    const queryErr = error || toursError!;
    if (isSupabaseMissingTableError(queryErr)) {
      return res.status(200).json({ items: getSeedDestinationsWithCounts(), fallback: true });
    }
    return sendSupabaseQueryError(res, queryErr, 'Failed to load destinations');
  }

  if (!data || data.length === 0) {
    return res.status(200).json({ items: getSeedDestinationsWithCounts(), fallback: true });
  }

  const items = data.map((row) => {
    const dest = mapSupabaseDestinationRow(row as Record<string, unknown>);
    const matching = (tourRows || []).filter(
      (t) =>
        String(t.country || '').toLowerCase() === dest.country.toLowerCase() &&
        String(t.destination || '').toLowerCase() === dest.city.toLowerCase()
    );
    return {
      ...dest,
      tourCount: matching.length,
      verifiedCount: matching.filter((t) => t.verification_status === 'verified').length,
    };
  });

  return res.status(200).json({ items });
}
