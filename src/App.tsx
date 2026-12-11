import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { TRANSLATIONS } from './i18n/translations.ts';
import { fetchSiteSettings, subscribeLiveSync } from './lib/api.ts';
import { updatePageSeo } from './lib/seo.ts';
import { AboutPage } from './pages/AboutPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { BookingConfirmedPage } from './pages/BookingConfirmedPage.tsx';
import { BookingPage } from './pages/BookingPage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { CountriesPage } from './pages/CountriesPage.tsx';
import { DeliverablesPage } from './pages/DeliverablesPage.tsx';
import { DestinationsPage } from './pages/DestinationsPage.tsx';
import { FaqPage } from './pages/FaqPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { HotelsPage } from './pages/HotelsPage.tsx';
import { LegalPage } from './pages/LegalPage.tsx';
import { NewsPage } from './pages/NewsPage.tsx';
import { ReviewsPage } from './pages/ReviewsPage.tsx';
import { TourDetailPage } from './pages/TourDetailPage.tsx';
import type { Language, SiteSettings } from './shared/types.ts';
import { DEFAULT_SITE_SETTINGS, normalizeSiteSettings } from './shared/validation.ts';

function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem('imperiya_lang');
    if (saved === 'uz' || saved === 'ru' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'uz';
}

function TourDetailRoute(props: {
  lang: Language;
  siteSettings: SiteSettings;
  syncVersion: number;
  onNavigate: (path: string) => void;
}) {
  const { slug = '' } = useParams<{ slug: string }>();
  return (
    <TourDetailPage
      lang={props.lang}
      tourIdOrSlug={slug}
      siteSettings={props.siteSettings}
      syncVersion={props.syncVersion}
      onNavigate={props.onNavigate}
    />
  );
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected application error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('IMPERIYA UI ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-6 py-12 text-center text-[#111113]">
          <div className="max-w-md rounded-2xl border border-black/10 bg-white p-8 shadow-sm">
            <p className="font-mono text-xs uppercase tracking-widest text-[#9D7B38]">
              IMPERIYA TRAVEL.UZ
            </p>
            <h1 className="mt-2 font-display text-2xl font-semibold">
              Sahifani yuklashda muammo yuz berdi
            </h1>
            <p className="mt-2 text-xs text-[#55555D]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#0A0A0B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
            >
              Sahifani yangilash
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() =>
    normalizeSiteSettings(DEFAULT_SITE_SETTINGS)
  );
  const [syncVersion, setSyncVersion] = useState(0);
  const [settingsError, setSettingsError] = useState('');

  const safeSiteSettings = useMemo(
    () => normalizeSiteSettings(siteSettings),
    [siteSettings]
  );

  const handleSiteSettingsChange = useCallback((next: SiteSettings) => {
    setSiteSettings(normalizeSiteSettings(next));
  }, []);

  const location = useLocation();
  const routerNavigate = useNavigate();

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem('imperiya_lang', nextLang);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    let active = true;
    fetchSiteSettings()
      .then((loaded) => {
        if (!active) return;
        setSiteSettings(normalizeSiteSettings(loaded));
        setSettingsError('');
      })
      .catch((err) => {
        if (!active) return;
        setSiteSettings((prev) => normalizeSiteSettings(prev));
        setSettingsError((err as Error).message || 'Site settings unavailable');
      });
    return () => {
      active = false;
    };
  }, [syncVersion]);

  useEffect(() => {
    const unsubscribe = subscribeLiveSync(() => {
      setSyncVersion((v) => v + 1);
    });
    return unsubscribe;
  }, []);

  const navigate = useCallback(
    (rawPath: string) => {
      const url = new URL(rawPath, window.location.origin);
      routerNavigate(`${url.pathname}${url.search}${url.hash}`);
      if (url.hash) {
        requestAnimationFrame(() => {
          const target = document.getElementById(url.hash.slice(1));
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [routerNavigate]
  );

  const { pathname, search } = location;

  useEffect(() => {
    const t = TRANSLATIONS[lang] || TRANSLATIONS.uz;
    const brandName = safeSiteSettings.siteName || t.brand;

    if (pathname === '/' || pathname === '') {
      const customSeoTitle =
        lang === 'ru'
          ? safeSiteSettings.seoTitleRu
          : lang === 'en'
            ? safeSiteSettings.seoTitleEn
            : safeSiteSettings.seoTitleUz;
      const customSeoDesc =
        lang === 'ru'
          ? safeSiteSettings.seoDescriptionRu
          : lang === 'en'
            ? safeSiteSettings.seoDescriptionEn
            : safeSiteSettings.seoDescriptionUz;
      const heroTitle =
        lang === 'ru'
          ? safeSiteSettings.heroTitleRu
          : lang === 'en'
            ? safeSiteSettings.heroTitleEn
            : safeSiteSettings.heroTitleUz;
      const heroSub =
        lang === 'ru'
          ? safeSiteSettings.heroSubtitleRu
          : lang === 'en'
            ? safeSiteSettings.heroSubtitleEn
            : safeSiteSettings.heroSubtitleUz;
      updatePageSeo({
        title: customSeoTitle || `${brandName} — ${heroTitle}`,
        description: customSeoDesc || heroSub,
        canonicalPath: '/',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/tours') {
      updatePageSeo({
        title: `${t.catalog.title} — ${brandName}`,
        description: t.catalog.subtitle,
        canonicalPath: '/tours',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/countries') {
      updatePageSeo({
        title: `${t.pages.countriesTitle} — ${brandName}`,
        description: t.pages.countriesSubtitle,
        canonicalPath: '/countries',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/destinations') {
      updatePageSeo({
        title: `${t.pages.destinationsTitle} — ${brandName}`,
        description: t.pages.destinationsSubtitle,
        canonicalPath: '/destinations',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/hotels') {
      updatePageSeo({
        title: `${t.pages.hotelsTitle} — ${brandName}`,
        description: t.pages.hotelsSubtitle,
        canonicalPath: '/hotels',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/news') {
      updatePageSeo({
        title: `${t.pages.newsTitle} — ${brandName}`,
        description: t.pages.newsSubtitle,
        canonicalPath: '/news',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/about') {
      updatePageSeo({
        title: `${t.pages.aboutPageTitle} — ${brandName}`,
        description: t.pages.aboutPageSubtitle,
        canonicalPath: '/about',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/reviews') {
      updatePageSeo({
        title: `${t.pages.reviewsPageTitle} — ${brandName}`,
        description: t.pages.reviewsPageSubtitle,
        canonicalPath: '/reviews',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/contact') {
      updatePageSeo({
        title: `${t.pages.contactPageTitle} — ${brandName}`,
        description: t.pages.contactPageSubtitle,
        canonicalPath: '/contact',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/booking') {
      updatePageSeo({
        title: `${t.pages.bookingPageTitle} — ${brandName}`,
        description: t.pages.bookingPageSubtitle,
        canonicalPath: '/booking',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname.startsWith('/booking/confirmed/')) {
      updatePageSeo({
        title: `${t.pages.confirmedTitle} — ${brandName}`,
        description: t.pages.confirmedSubtitle,
        canonicalPath: pathname,
        noIndex: true,
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/faq') {
      updatePageSeo({
        title: `${t.sections.faqTitle} — ${brandName}`,
        description: t.sections.faqSubtitle,
        canonicalPath: '/faq',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/privacy') {
      updatePageSeo({
        title: `${t.pages.privacyTitle} — ${brandName}`,
        description: t.footer.tagline,
        canonicalPath: '/privacy',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/terms') {
      updatePageSeo({
        title: `${t.pages.termsTitle} — ${brandName}`,
        description: t.footer.tagline,
        canonicalPath: '/terms',
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/deliverables') {
      updatePageSeo({
        title: `${t.footer.setupGuide} — ${brandName}`,
        description: t.footer.tagline,
        canonicalPath: '/deliverables',
        noIndex: true,
        siteSettings: safeSiteSettings,
      });
    } else if (pathname === '/admin') {
      updatePageSeo({
        title: `Admin Dashboard — ${brandName}`,
        description: 'IMPERIYA TRAVEL.UZ administrator dashboard.',
        canonicalPath: '/admin',
        noIndex: true,
        siteSettings: safeSiteSettings,
      });
    }
  }, [pathname, lang, safeSiteSettings]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#111113]">
      <Navbar
        lang={lang}
        currentPath={pathname}
        siteSettings={safeSiteSettings}
        onNavigate={navigate}
        onChangeLang={setLang}
      />
      {settingsError && (
        <div
          role="alert"
          data-testid="site-settings-error"
          className="border-b border-red-300 bg-red-50 px-6 py-2.5 text-center text-xs text-red-900"
        >
          {settingsError}
        </div>
      )}
      <div className="flex-1">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                lang={lang}
                siteSettings={safeSiteSettings}
                syncVersion={syncVersion}
                onChangeLang={setLang}
                onNavigate={navigate}
              />
            }
          />
          <Route
            path="/tours"
            element={
              <CatalogPage
                lang={lang}
                initialQueryString={search}
                syncVersion={syncVersion}
                onNavigate={navigate}
              />
            }
          />
          <Route
            path="/tours/:slug"
            element={
              <TourDetailRoute
                lang={lang}
                siteSettings={safeSiteSettings}
                syncVersion={syncVersion}
                onNavigate={navigate}
              />
            }
          />
          <Route
            path="/countries"
            element={
              <CountriesPage
                lang={lang}
                syncVersion={syncVersion}
                onNavigate={navigate}
              />
            }
          />
          <Route
            path="/destinations"
            element={
              <DestinationsPage
                lang={lang}
                syncVersion={syncVersion}
                onNavigate={navigate}
              />
            }
          />
          <Route
            path="/hotels"
            element={
              <HotelsPage
                lang={lang}
                syncVersion={syncVersion}
                onNavigate={navigate}
              />
            }
          />
          <Route
            path="/news"
            element={<NewsPage lang={lang} syncVersion={syncVersion} />}
          />
          <Route
            path="/about"
            element={
              <AboutPage
                lang={lang}
                siteSettings={safeSiteSettings}
                onNavigate={navigate}
              />
            }
          />
          <Route
            path="/reviews"
            element={<ReviewsPage lang={lang} syncVersion={syncVersion} />}
          />
          <Route
            path="/contact"
            element={
              <ContactPage
                lang={lang}
                siteSettings={safeSiteSettings}
                syncVersion={syncVersion}
              />
            }
          />
          <Route
            path="/booking"
            element={
              <BookingPage
                lang={lang}
                initialQueryString={search}
                siteSettings={safeSiteSettings}
                syncVersion={syncVersion}
              />
            }
          />
          <Route
            path="/booking/confirmed/:code"
            element={
              <BookingConfirmedPage
                lang={lang}
                siteSettings={safeSiteSettings}
                onNavigate={navigate}
              />
            }
          />
          <Route
            path="/faq"
            element={<FaqPage lang={lang} onNavigate={navigate} />}
          />
          <Route
            path="/privacy"
            element={<LegalPage lang={lang} kind="privacy" />}
          />
          <Route
            path="/terms"
            element={<LegalPage lang={lang} kind="terms" />}
          />
          <Route
            path="/admin"
            element={
              <AdminPage
                lang={lang}
                siteSettings={safeSiteSettings}
                onSiteSettingsChange={handleSiteSettingsChange}
                onNavigate={navigate}
              />
            }
          />
          <Route path="/deliverables" element={<DeliverablesPage lang={lang} />} />
          <Route
            path="*"
            element={
              <HomePage
                lang={lang}
                siteSettings={safeSiteSettings}
                syncVersion={syncVersion}
                onChangeLang={setLang}
                onNavigate={navigate}
              />
            }
          />
        </Routes>
      </div>
      <Footer
        lang={lang}
        siteSettings={safeSiteSettings}
        onChangeLang={setLang}
        onNavigate={navigate}
      />
    </div>
  );
}

const ROUTER_BASENAME =
  import.meta.env.BASE_URL && import.meta.env.BASE_URL !== '/'
    ? import.meta.env.BASE_URL.replace(/\/+$/, '')
    : '/';

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter basename={ROUTER_BASENAME}>
        <AppShell />
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
