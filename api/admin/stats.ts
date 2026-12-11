import { requireVercelAdmin } from '../_lib/auth.ts';
import { setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const admin = await requireVercelAdmin(req, res);
  if (!admin) return;
  const { supabase } = admin;

  const [
    totalTours,
    verifiedTours,
    availableTours,
    totalDestinations,
    totalHotels,
    publishedOffers,
    newsCount,
    mediaCount,
    totalBookings,
    newBookings,
    approvedReviews,
    pendingReviews,
  ] = await Promise.all([
    supabase.from('tours').select('id', { count: 'exact', head: true }),
    supabase.from('tours').select('id', { count: 'exact', head: true }).eq('verification_status', 'verified'),
    supabase.from('tours').select('id', { count: 'exact', head: true }).eq('is_available', true),
    supabase.from('destinations').select('id', { count: 'exact', head: true }),
    supabase.from('hotels').select('id', { count: 'exact', head: true }),
    supabase.from('offers').select('id', { count: 'exact', head: true }).eq('is_published', true),
    supabase.from('news').select('id', { count: 'exact', head: true }),
    supabase.from('media').select('id', { count: 'exact', head: true }),
    supabase.from('bookings').select('id', { count: 'exact', head: true }),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('is_approved', true),
    supabase.from('reviews').select('id', { count: 'exact', head: true }).eq('is_approved', false),
  ]);

  const totalT = totalTours.count ?? 0;
  const availT = availableTours.count ?? 0;

  res.status(200).json({
    stats: {
      totalTours: totalT,
      verifiedTours: verifiedTours.count ?? 0,
      availableTours: availT,
      unavailableTours: Math.max(0, totalT - availT),
      totalDestinations: totalDestinations.count ?? 0,
      totalHotels: totalHotels.count ?? 0,
      publishedOffers: publishedOffers.count ?? 0,
      newsCount: newsCount.count ?? 0,
      mediaCount: mediaCount.count ?? 0,
      totalBookings: totalBookings.count ?? 0,
      newBookings: newBookings.count ?? 0,
      approvedReviews: approvedReviews.count ?? 0,
      pendingReviews: pendingReviews.count ?? 0,
    },
  });
}
