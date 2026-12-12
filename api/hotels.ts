import { enrichHotelsWithTourMedia, getSeedHotels, getCachedSeedTours } from '../src/shared/catalog.ts';
import { mapSupabaseHotelRow, mapSupabaseTourRow } from '../src/shared/mappers.ts';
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
    return res.status(200).json({
      items: enrichHotelsWithTourMedia(getSeedHotels(), getCachedSeedTours()),
      fallback: true,
    });
  }

  const [hotelsRes, toursRes] = await Promise.all([
    supabase
      .from('hotels')
      .select('*')
      .eq('is_published', true)
      .order('stars', { ascending: false })
      .order('name', { ascending: true }),
    supabase
      .from('tours')
      .select('id,slug,hotel_name,country,hotel_photos,hotel_gallery')
      .eq('is_available', true)
      .eq('publication_status', 'published'),
  ]);

  if (hotelsRes.error) {
    if (isSupabaseMissingTableError(hotelsRes.error)) {
      return res.status(200).json({
        items: enrichHotelsWithTourMedia(getSeedHotels(), getCachedSeedTours()),
        fallback: true,
      });
    }
    return sendSupabaseQueryError(res, hotelsRes.error, 'Failed to load hotels');
  }

  const mappedHotels = (hotelsRes.data || []).map((row) =>
    mapSupabaseHotelRow(row as Record<string, unknown>)
  );
  const mappedTours = (toursRes.data || []).map((row) =>
    mapSupabaseTourRow(row as Record<string, unknown>)
  );

  return res.status(200).json({
    items: enrichHotelsWithTourMedia(mappedHotels, mappedTours),
  });
}
