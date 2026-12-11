# IMPERIYA TRAVEL.UZ — SEO, Google Analytics 4 & Google Search Console Setup

## 1. Built-In Technical SEO Architecture

- **Dynamic Route Metadata (`src/lib/seo.ts`)**: Every route (`/`, `/tours`, `/countries`, `/destinations`, `/hotels`, `/about`, `/reviews`, `/contact`, `/booking`, `/faq`, `/privacy`, `/terms`, `/tours/:slug`) updates `<title>`, `<meta name="description">`, `<link rel="canonical">`, OpenGraph (`og:title`, `og:description`, `og:url`), Twitter Cards, and multilingual `hreflang` links (`uz`, `ru`, `en`, `x-default`).
- **Admin-Editable SEO Settings**: In `/admin -> Sayt va Xavfsizlik -> 4. Brend, Logotip, Ijtimoiy Tarmoqlar va Google SEO`, administrators can edit custom SEO titles & descriptions (`UZ` / `RU` / `EN`), upload the site logo, and configure Google Analytics 4 (`G-XXXXXXXXXX`) and Google Search Console verification tokens without touching code.
- **Dynamic XML Sitemap (`/sitemap.xml`)**: Lists all public pages and available published `/tours/:slug` detail URLs automatically (served by `server.ts` locally and `api/sitemap.ts` on Vercel), omitting internal/private routes.
- **Robots Policy (`/robots.txt` & `X-Robots-Tag`)**: Allows public crawlable routes while disallowing `/admin`, `/api/`, `/booking/confirmed`, and `/deliverables`, with `noindex, nofollow` meta tags on private routes.
- **Schema.org Structured Data (`JSON-LD`)**:
  - `TravelAgency` schema on pages with phone & social profiles.
  - `TouristTrip` + `Hotel` schema on `/tours/:slug` pages. `Offer` price markup is only included when a tour has verified admin pricing (strictly omitted for `"Price on request"` / `DEMO` tours).

## 2. Google Analytics 4 (GA4) Setup

1. Create a **Google Analytics 4** property and Web Data Stream for your custom domain.
2. Copy the **Measurement ID** (`G-XXXXXXXXXX`).
3. Paste it into `/admin -> Sayt va Xavfsizlik -> Google Analytics 4 ID` and save — the tracker activates dynamically on public pages.

## 3. Google Search Console Setup

1. Deploy your site to your custom domain (`https://imperiyatravel.uz`) and set `APP_URL` to that URL.
2. Open [Google Search Console](https://search.google.com/search-console) and add a **Domain** (recommended) or **URL Prefix** property.
3. Verify ownership:
   - Either add the DNS TXT record provided by Search Console at your domain registrar, **or**
   - Paste the HTML `google-site-verification` token into `/admin -> Sayt va Xavfsizlik -> Google Search Console Code` and click Save.
4. Open **Sitemaps** in Search Console and submit `https://imperiyatravel.uz/sitemap.xml`.
5. Use **URL Inspection** on `/` and `/tours` to verify live rendering and mobile usability.

*Important Note: Submitting a sitemap and verifying Search Console enables Google Search discovery and crawl diagnostics, but does not guarantee automatic or immediate search ranking or indexing.*
