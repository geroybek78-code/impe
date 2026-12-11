import { mapSupabaseHotelRow } from '../src/shared/mappers.ts';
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
  if (!supabase) return res.status(200).json({ items: [], fallback: true });

  const { data, error } = await supabase
    .from('hotels')
    .select('*')
    .eq('is_published', true)
    .order('stars', { ascending: false })
    .order('name', { ascending: true });

  if (error) {
    if (isSupabaseMissingTableError(error)) {
      return res.status(200).json({ items: [], fallback: true });
    }
    return sendSupabaseQueryError(res, error, 'Failed to load hotels');
  }
  return res.status(200).json({
    items: (data || []).map((row) => mapSupabaseHotelRow(row as Record<string, unknown>)),
  });
}
