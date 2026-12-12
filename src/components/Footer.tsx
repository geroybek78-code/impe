import { Phone, Send } from 'lucide-react';
import { useMemo } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language, SiteSettings } from '../shared/types.ts';
import {
  DEFAULT_SITE_SETTINGS,
  isSafeExternalUrl,
  isSafeImageSrc,
  isSafeTelHref,
  normalizeSiteSettings,
  resolvePublicAssetUrl,
} from '../shared/validation.ts';

interface FooterProps {
  lang: Language;
  siteSettings?: SiteSettings;
  onChangeLang: (lang: Language) => void;
  onNavigate: (path: string) => void;
}

export function Footer({ lang, siteSettings = DEFAULT_SITE_SETTINGS, onChangeLang, onNavigate }: FooterProps) {
  const safeSettings = useMemo(() => normalizeSiteSettings(siteSettings), [siteSettings]);
  const t = TRANSLATIONS[lang];
  const officeAddress =
    lang === 'ru'
      ? safeSettings.officeAddressRu
      : lang === 'en'
        ? safeSettings.officeAddressEn
        : safeSettings.officeAddressUz;
  const workingHours =
    lang === 'ru'
      ? safeSettings.workingHoursRu
      : lang === 'en'
        ? safeSettings.workingHoursEn
        : safeSettings.workingHoursUz;
  const safeTelegramUrl = isSafeExternalUrl(safeSettings.telegramUrl)
    ? safeSettings.telegramUrl
    : DEFAULT_SITE_SETTINGS.telegramUrl;
  const safePhoneHref = isSafeTelHref(safeSettings.phoneHref)
    ? safeSettings.phoneHref
    : DEFAULT_SITE_SETTINGS.phoneHref;
  const brandName = safeSettings.siteName || 'IMPERIYA TRAVEL.UZ';
  const hasLogo = Boolean(safeSettings.logoUrl && isSafeImageSrc(safeSettings.logoUrl));
  const enabledLangs = safeSettings.enabledLanguages?.length
    ? safeSettings.enabledLanguages
    : (['uz', 'ru', 'en'] as Language[]);

  const socialLinks = [
    { label: 'Instagram', url: safeSettings.instagramUrl },
    { label: 'Facebook', url: safeSettings.facebookUrl },
    { label: 'YouTube', url: safeSettings.youtubeUrl },
  ].filter((item) => item.url && isSafeExternalUrl(item.url));

  const link = (path: string, label: string) => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(path);
      }}
      className="hover:text-[#DFC389] transition-colors"
    >
      {label}
    </a>
  );

  return (
    <footer className="border-t border-[#C8A45D]/20 bg-[#0A0A0B] text-[#FAF9F6]">
      <div className="mx-auto max-w-[1320px] px-6 py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-3 font-display text-2xl font-semibold tracking-tight text-[#FAF9F6]"
            >
              {hasLogo && (
                <img
                  src={resolvePublicAssetUrl(safeSettings.logoUrl)}
                  alt={brandName}
                  className="h-8 w-8 rounded object-cover"
                />
              )}
              <span>{brandName}</span>
            </a>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#B5B3AD]">
              {t.footer.tagline}
            </p>
            <div className="mt-6 inline-flex items-center gap-1 rounded-lg border border-white/15 p-1">
              {enabledLangs.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold uppercase transition-colors whitespace-nowrap shrink-0 ${
                    lang === code
                      ? 'bg-[#C8A45D] text-[#0A0A0B]'
                      : 'text-[#B5B3AD] hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            {socialLinks.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#D6D3CC]">
                {socialLinks.map((item) => (
                  <a
                    key={item.label}
                    href={item.url!}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#DFC389] underline underline-offset-4"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#C8A45D]">
              {t.footer.exploreHeading}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D6D3CC]">
              <li>{link('/tours', t.nav.catalog)}</li>
              <li>{link('/countries', t.nav.countries)}</li>
              <li>{link('/destinations', t.nav.destinations)}</li>
              <li>{link('/hotels', t.nav.hotels)}</li>
              <li>{link('/news', t.nav.news)}</li>
              <li>{link('/reviews', t.nav.reviews)}</li>
              <li>{link('/about', t.nav.about)}</li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#C8A45D]">
              {t.footer.legalHeading}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#D6D3CC]">
              <li>{link('/booking', t.nav.bookNow)}</li>
              <li>{link('/contact', t.nav.contact)}</li>
              <li>{link('/faq', t.nav.faq)}</li>
              <li>{link('/privacy', t.nav.privacy)}</li>
              <li>{link('/terms', t.nav.terms)}</li>
              <li>{link('/deliverables', t.footer.setupGuide)}</li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#C8A45D]">
              {t.sections.contactTitle}
            </h3>
            <div className="mt-4 space-y-2.5 text-sm text-[#D6D3CC]">
              <p>{officeAddress}</p>
              <p className="text-xs text-[#9C9991]">{workingHours}</p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={safeTelegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8A45D]/40 bg-[#C8A45D]/10 px-3 py-1.5 text-xs font-semibold text-[#DFC389] transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{t.booking.contactTelegramBtn}</span>
                </a>
                <a
                  href={safePhoneHref}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold tabular-nums text-[#FAF9F6] transition-colors hover:border-[#C8A45D] hover:text-[#DFC389]"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>{safeSettings.phoneDisplay}</span>
                </a>
              </div>
              <div className="pt-3 flex flex-wrap items-center gap-4 text-xs text-[#DFC389]">
                <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="hover:underline">
                  {t.footer.sitemap}
                </a>
                <a href="/robots.txt" target="_blank" rel="noreferrer" className="hover:underline">
                  {t.footer.robots}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-[#9C9991]">
          <p>© {new Date().getFullYear()} {t.footer.rights}</p>
          <p>O&apos;zbekiston · @Imperialtravel_Andijon</p>
        </div>
      </div>
    </footer>
  );
}
