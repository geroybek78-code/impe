import type { SiteSettings, Tour } from '../shared/types.ts';

export function updatePageSeo(opts: {
  title: string;
  description: string;
  canonicalPath: string;
  noIndex?: boolean;
  tour?: Tour | null;
  siteSettings?: SiteSettings;
}) {
  document.title = opts.title;

  const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector<HTMLMetaElement>(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.content = content;
  };

  setMeta(
    'meta[name="robots"]',
    'name',
    'robots',
    opts.noIndex ? 'noindex, nofollow' : 'index, follow'
  );
  setMeta('meta[name="description"]', 'name', 'description', opts.description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', opts.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', opts.description);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', opts.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', opts.description);

  const origin = window.location.origin;
  const canonicalUrl = `${origin}${opts.canonicalPath}`;
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

  // Hreflang alternates for multilingual SEO (uz, ru, en, x-default)
  const hreflangs: Array<[string, string]> = [
    ['uz', canonicalUrl],
    ['ru', `${canonicalUrl}${canonicalUrl.includes('?') ? '&' : '?'}lang=ru`],
    ['en', `${canonicalUrl}${canonicalUrl.includes('?') ? '&' : '?'}lang=en`],
    ['x-default', canonicalUrl],
  ];
  for (const [code, href] of hreflangs) {
    let linkEl = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${code}"]`);
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.rel = 'alternate';
      linkEl.hreflang = code;
      document.head.appendChild(linkEl);
    }
    linkEl.href = href;
  }

  // Optional Google Search Console verification tag configured in Admin
  if (opts.siteSettings?.gscVerification) {
    setMeta(
      'meta[name="google-site-verification"]',
      'name',
      'google-site-verification',
      opts.siteSettings.gscVerification
    );
  }

  // Optional Google Analytics 4 snippet when GA4 Measurement ID is configured
  const gaId = opts.siteSettings?.googleAnalyticsId?.trim();
  if (gaId && /^G-[A-Z0-9]+$/i.test(gaId) && !document.getElementById('ga4-script')) {
    const s = document.createElement('script');
    s.id = 'ga4-script';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(s);

    const inline = document.createElement('script');
    inline.id = 'ga4-init';
    inline.textContent = `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`;
    document.head.appendChild(inline);
  }

  const existingOrgLd = document.getElementById('ld-json-org');
  if (existingOrgLd) existingOrgLd.remove();

  const orgScript = document.createElement('script');
  orgScript.id = 'ld-json-org';
  orgScript.type = 'application/ld+json';
  orgScript.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    name: opts.siteSettings?.siteName || 'IMPERIYA TRAVEL.UZ',
    url: origin,
    telephone: opts.siteSettings?.phoneDisplay || '+998 88 999 00 15',
    sameAs: [
      opts.siteSettings?.telegramUrl || 'https://t.me/Imperialtravel_Andijon',
      opts.siteSettings?.instagramUrl,
      opts.siteSettings?.facebookUrl,
      opts.siteSettings?.youtubeUrl,
    ].filter(Boolean),
  });
  document.head.appendChild(orgScript);

  const existingTourLd = document.getElementById('ld-json-tour');
  if (existingTourLd) existingTourLd.remove();

  if (opts.tour) {
    const script = document.createElement('script');
    script.id = 'ld-json-tour';
    script.type = 'application/ld+json';

    const payload: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: `${opts.tour.hotelName} — ${opts.tour.destination}, ${opts.tour.country}`,
      description: opts.description,
      touristType: `${opts.tour.hotelStars}-Star Hospitality`,
      itinerary: {
        '@type': 'ItemList',
        numberOfItems: opts.tour.durationNights,
      },
      provider: {
        '@type': 'TravelAgency',
        name: 'IMPERIYA TRAVEL.UZ',
        telephone: '+998 88 999 00 15',
      },
      subjectOf: {
        '@type': 'Hotel',
        name: opts.tour.hotelName,
        starRating: {
          '@type': 'Rating',
          ratingValue: opts.tour.hotelStars,
          bestRating: 5,
        },
        address: opts.tour.hotelLocation,
      },
    };

    if (
      opts.tour.verificationStatus === 'verified' &&
      opts.tour.priceStatus === 'verified' &&
      opts.tour.price !== null
    ) {
      payload.offers = {
        '@type': 'Offer',
        price: String(opts.tour.price),
        priceCurrency: opts.tour.currency,
        availability: opts.tour.isAvailable
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        url: canonicalUrl,
      };
    }

    script.textContent = JSON.stringify(payload);
    document.head.appendChild(script);
  }
}
