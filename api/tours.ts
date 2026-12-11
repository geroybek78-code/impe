import { findSeedTourByIdOrSlug, querySeedTours } from '../src/shared/catalog.ts';
import { mapSupabaseTourRow } from '../src/shared/mappers.ts';
import type { CatalogFilters, MealPlan, TourSortOption } from '../src/shared/types.ts';
import {
  getSupabaseServiceClient,
  isSupabaseMissingTableError,
  sendSupabaseQueryError,
  setNoStore,
} from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

function extractSeedFilters(req: VercelRequest): CatalogFilters {
  const sortRaw = typeof req.query.sort === 'string' ? req.query.sort : 'default';
  const sort: TourSortOption =
    sortRaw === 'price_asc' ||
    sortRaw === 'price_desc' ||
    sortRaw === 'newest' ||
    sortRaw === 'stars_desc'
      ? sortRaw
      : sortRaw === 'stars'
        ? 'stars_desc'
        : 'default';

  return {
    q: typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : undefined,
    country: typeof req.query.country === 'string' && req.query.country.trim() ? req.query.country.trim() : undefined,
    destination:
      typeof req.query.destination === 'string' && req.query.destination.trim()
        ? req.query.destination.trim()
        : undefined,
    stars: typeof req.query.stars === 'string' && req.query.stars.trim() ? Number(req.query.stars) : undefined,
    duration:
      typeof req.query.duration === 'string' && req.query.duration.trim() ? Number(req.query.duration) : undefined,
    departureDate:
      typeof req.query.departureDate === 'string' && req.query.departureDate.trim()
        ? req.query.departureDate.trim()
        : undefined,
    mealPlan:
      typeof req.query.mealPlan === 'string' && req.query.mealPlan.trim()
        ? (req.query.mealPlan.trim() as MealPlan)
        : undefined,
    minPrice:
      typeof req.query.minPrice === 'string' && req.query.minPrice.trim() ? Number(req.query.minPrice) : undefined,
    maxPrice:
      typeof req.query.maxPrice === 'string' && req.query.maxPrice.trim() ? Number(req.query.maxPrice) : undefined,
    verificationStatus:
      req.query.verificationStatus === 'verified' || req.query.verificationStatus === 'unverified'
        ? req.query.verificationStatus
        : undefined,
    featured: req.query.featured === 'true',
    specialOffer: req.query.specialOffer === 'true',
    sort,
    page: Math.max(1, Number(req.query.page || 1)),
    limit: Math.min(48, Math.max(1, Number(req.query.limit || 12))),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const slug = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
  const supabase = getSupabaseServiceClient();

  if (!supabase) {
    if (slug) {
      const found = findSeedTourByIdOrSlug(slug);
      if (!found) return res.status(404).json({ error: 'Tour not found' });
      return res.status(200).json({ tour: found, fallback: true });
    }
    return res.status(200).json(querySeedTours(extractSeedFilters(req)));
  }

  if (slug) {
    const safeUpper = slug.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const safeSlug = slug.replace(/[^a-zA-Z0-9-_]/g, '');
    const { data, error } = await supabase
      .from('tours')
      .select('*')
      .or(`slug.eq.${safeSlug},id.eq.${safeUpper}`)
      .eq('is_available', true)
      .eq('publication_status', 'published')
      .maybeSingle();

    if (error) {
      if (isSupabaseMissingTableError(error)) {
        const found = findSeedTourByIdOrSlug(slug);
        if (!found) return res.status(404).json({ error: 'Tour not found' });
        return res.status(200).json({ tour: found, fallback: true });
      }
      return sendSupabaseQueryError(res, error, 'Failed to load tour');
    }
    if (!data) return res.status(404).json({ error: 'Tour not found' });
    return res.status(200).json({ tour: mapSupabaseTourRow(data as Record<string, unknown>) });
  }

  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from('tours')
    .select('*', { count: 'exact' })
    .eq('is_available', true)
    .eq('publication_status', 'published');

  if (typeof req.query.q === 'string' && req.query.q.trim()) {
    const cleanQ = req.query.q.trim().replace(/[,%().*\\]/g, ' ').slice(0, 80);
    if (cleanQ.trim()) {
      query = query.or(
        `id.ilike.%${cleanQ}%,title.ilike.%${cleanQ}%,country.ilike.%${cleanQ}%,destination.ilike.%${cleanQ}%,hotel_name.ilike.%${cleanQ}%,hotel_location.ilike.%${cleanQ}%`
      );
    }
  }
  if (typeof req.query.country === 'string' && req.query.country.trim()) {
    query = query.ilike('country', req.query.country.trim());
  }
  if (typeof req.query.destination === 'string' && req.query.destination.trim()) {
    query = query.ilike('destination', req.query.destination.trim());
  }
  if (typeof req.query.stars === 'string' && req.query.stars.trim()) {
    query = query.eq('hotel_stars', Number(req.query.stars));
  }
  if (typeof req.query.duration === 'string' && req.query.duration.trim()) {
    query = query.eq('duration_nights', Number(req.query.duration));
  }
  if (typeof req.query.mealPlan === 'string' && req.query.mealPlan.trim()) {
    query = query.eq('meal_plan', req.query.mealPlan.trim());
  }
  if (typeof req.query.maxPrice === 'string' && req.query.maxPrice.trim()) {
    query = query
      .eq('verification_status', 'verified')
      .lte('price', Number(req.query.maxPrice));
  }
  if (
    req.query.verificationStatus === 'verified' ||
    req.query.verificationStatus === 'unverified'
  ) {
    query = query.eq('verification_status', req.query.verificationStatus);
  }
  if (req.query.featured === 'true') {
    query = query.eq('is_featured', true);
  }
  if (req.query.specialOffer === 'true') {
    query = query.eq('is_special_offer', true);
  }

  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'default';
  if (sort === 'price_asc') {
    query = query.order('price', { ascending: true, nullsFirst: false });
  } else if (sort === 'price_desc') {
    query = query.order('price', { ascending: false, nullsFirst: false });
  } else if (sort === 'stars_desc' || sort === 'stars') {
    query = query.order('hotel_stars', { ascending: false }).order('id', { ascending: true });
  } else if (sort === 'newest') {
    query = query.order('updated_at', { ascending: false });
  } else {
    query = query.order('is_featured', { ascending: false }).order('id', { ascending: true });
  }

  const { data, error, count } = await query.range(from, to);
  if (error) {
    if (isSupabaseMissingTableError(error)) {
      return res.status(200).json(querySeedTours(extractSeedFilters(req)));
    }
    return sendSupabaseQueryError(res, error, 'Failed to load tours');
  }

  const { count: verifiedCount } = await supabase
    .from('tours')
    .select('id', { count: 'exact', head: true })
    .eq('is_available', true)
    .eq('publication_status', 'published')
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
