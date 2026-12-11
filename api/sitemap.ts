import { getCachedSeedTours } from '../src/shared/catalog.ts';
import { getSupabaseServiceClient } from './_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from './_lib/types.ts';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const baseUrl = (process.env.APP_URL || process.env.VITE_SITE_URL || 'https://imperiyatravel.uz').replace(/\/+$/, '');
  const staticPaths = [
    '/',
    '/tours',
    '/countries',
    '/destinations',
    '/hotels',
    '/news',
    '/about',
    '/reviews',
    '/contact',
    '/booking',
    '/faq',
    '/privacy',
    '/terms',
  ];

  const supabase = getSupabaseServiceClient();
  let tourSlugs: string[] = [];
  if (supabase) {
    const { data, error } = await supabase
      .from('tours')
      .select('slug')
      .eq('is_available', true)
      .eq('publication_status', 'published');
    if (!error && data && data.length > 0) {
      tourSlugs = data.map((row: { slug: string }) => `/tours/${row.slug}`);
    }
  }

  if (tourSlugs.length === 0) {
    tourSlugs = getCachedSeedTours()
      .filter((t) => t.isAvailable)
      .map((t) => `/tours/${t.slug}`);
  }

  const urls = [...staticPaths, ...tourSlugs];
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((p) => `  <url><loc>${baseUrl}${p}</loc></url>`),
    '</urlset>',
  ].join('\n');

  res.setHeader('Content-Type', 'application/xml');
  res.status(200).send(xml);
}
