import { mapSupabaseTourRow, mapTourToSupabaseRow } from '../../src/shared/mappers.ts';
import { validateTourInput } from '../../src/shared/validation.ts';
import { requireVercelAdmin } from '../_lib/auth.ts';
import { setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  if (req.method === 'GET') {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase.from('tours').select('*', { count: 'exact' });
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const cleanQ = req.query.q.trim().replace(/[,%().*\\]/g, ' ').slice(0, 80);
      if (cleanQ.trim()) {
        query = query.or(
          `id.ilike.%${cleanQ}%,title.ilike.%${cleanQ}%,country.ilike.%${cleanQ}%,destination.ilike.%${cleanQ}%,hotel_name.ilike.%${cleanQ}%`
        );
      }
    }
    if (typeof req.query.country === 'string' && req.query.country.trim()) {
      query = query.ilike('country', req.query.country.trim());
    }
    if (
      req.query.verificationStatus === 'verified' ||
      req.query.verificationStatus === 'unverified'
    ) {
      query = query.eq('verification_status', req.query.verificationStatus);
    }
    if (req.query.availability === 'available') {
      query = query.eq('is_available', true);
    } else if (req.query.availability === 'unavailable') {
      query = query.eq('is_available', false);
    }

    const { data, error, count } = await query
      .order('updated_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, to);

    if (error) return res.status(500).json({ error: error.message });

    const { count: verifiedCount } = await supabase
      .from('tours')
      .select('id', { count: 'exact', head: true })
      .eq('verification_status', 'verified');

    const total = count ?? (data?.length || 0);
    return res.status(200).json({
      items: (data || []).map((row) => mapSupabaseTourRow(row as Record<string, unknown>)),
      total,
      verifiedTotal: verifiedCount ?? 0,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  }

  if (req.method === 'POST') {
    const validated = validateTourInput((req.body || {}) as Record<string, unknown>);
    if (!validated.ok || !validated.data) {
      return res.status(400).json({ error: 'Validation failed', errors: validated.errors });
    }
    const row = mapTourToSupabaseRow(validated.data);
    const { data, error } = await supabase
      .from('tours')
      .upsert(row, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({ tour: mapSupabaseTourRow(data as Record<string, unknown>) });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
