import { Menu, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language, SiteSettings } from '../shared/types.ts';
import { DEFAULT_SITE_SETTINGS, isSafeImageSrc, normalizeSiteSettings, resolvePublicAssetUrl } from '../shared/validation.ts';

interface NavbarProps {
  lang: Language;
  currentPath: string;
  siteSettings?: SiteSettings;
  onNavigate: (path: string) => void;
  onChangeLang: (lang: Language) => void;
}

export function Navbar({
  lang,
  currentPath,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onNavigate,
  onChangeLang,
}: NavbarProps) {
  const safeSettings = useMemo(() => normalizeSiteSettings(siteSettings), [siteSettings]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = TRANSLATIONS[lang];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  const navItems = [
    { path: '/', label: t.nav.home },
    { path: '/tours', label: t.nav.catalog },
    { path: '/destinations', label: t.nav.destinations },
    { path: '/hotels', label: t.nav.hotels },
    { path: '/news', label: t.nav.news },
    { path: '/reviews', label: t.nav.reviews },
    { path: '/admin', label: t.nav.admin },
  ];

  const mobileLinks = [
    ...navItems,
    { path: '/countries', label: t.nav.countries },
    { path: '/about', label: t.nav.about },
    { path: '/contact', label: t.nav.contact },
    { path: '/faq', label: t.nav.faq },
    { path: '/privacy', label: t.nav.privacy },
    { path: '/terms', label: t.nav.terms },
    { path: '/deliverables', label: t.nav.deliverables },
  ];

  const brandName = safeSettings.siteName || 'IMPERIYA TRAVEL.UZ';
  const hasLogo = Boolean(safeSettings.logoUrl && isSafeImageSrc(safeSettings.logoUrl));
  const enabledLangs = safeSettings.enabledLanguages?.length
    ? safeSettings.enabledLanguages
    : (['uz', 'ru', 'en'] as Language[]);

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-[#FAF9F6]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-6 py-4">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-[#111113] whitespace-nowrap shrink-0"
        >
          {hasLogo && (
            <img
              src={resolvePublicAssetUrl(safeSettings.logoUrl)}
              alt={brandName}
              className="h-7 w-7 rounded object-cover"
            />
          )}
          <span>{brandName}</span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[#3A3A40]">
          {navItems.map((item) => {
            const isActive =
              item.path === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className={`whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#111113] underline decoration-[#C8A45D] decoration-2 underline-offset-8'
                    : 'hover:text-[#111113]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href="/booking"
            onClick={(e) => handleLinkClick(e, '/booking')}
            className="inline-flex items-center justify-center rounded-lg bg-[#0A0A0B] px-3 py-1.5 sm:px-4 sm:py-2 text-xs font-semibold tracking-wide text-[#FAF9F6] transition-colors duration-150 hover:bg-[#C8A45D] hover:text-[#0A0A0B] whitespace-nowrap shrink-0"
          >
            {t.nav.bookNow}
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-black/15 text-[#111113] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-black/10 bg-[#FAF9F6] px-6 py-5 md:hidden">
          <nav className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm font-medium text-[#111113]">
            {mobileLinks.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className="py-2.5 border-b border-black/5"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-1 rounded-lg border border-black/10 p-1">
              {enabledLangs.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-3 py-1.5 text-xs font-semibold uppercase rounded-md transition-colors ${
                    lang === code ? 'bg-[#0A0A0B] text-white' : 'text-[#55555D]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <a
              href="/booking"
              onClick={(e) => handleLinkClick(e, '/booking')}
              className="rounded-lg bg-[#0A0A0B] px-4 py-2 text-xs font-semibold text-white"
            >
              {t.nav.bookNow}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
