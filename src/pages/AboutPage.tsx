import { MapPin, Phone, Send, ShieldCheck } from 'lucide-react';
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

interface AboutPageProps {
  lang: Language;
  siteSettings?: SiteSettings;
  onNavigate: (path: string) => void;
}

export function AboutPage({
  lang,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onNavigate,
}: AboutPageProps) {
  const safeSettings = useMemo(() => normalizeSiteSettings(siteSettings), [siteSettings]);
  const t = TRANSLATIONS[lang];

  const aboutTitle =
    lang === 'ru'
      ? safeSettings.aboutTitleRu
      : lang === 'en'
        ? safeSettings.aboutTitleEn
        : safeSettings.aboutTitleUz;
  const aboutBody =
    lang === 'ru'
      ? safeSettings.aboutBodyRu
      : lang === 'en'
        ? safeSettings.aboutBodyEn
        : safeSettings.aboutBodyUz;
  const aboutMission =
    lang === 'ru'
      ? safeSettings.aboutMissionRu
      : lang === 'en'
        ? safeSettings.aboutMissionEn
        : safeSettings.aboutMissionUz;
  const aboutApproach =
    lang === 'ru'
      ? safeSettings.aboutApproachRu
      : lang === 'en'
        ? safeSettings.aboutApproachEn
        : safeSettings.aboutApproachUz;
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
  const aboutImageUrl = resolvePublicAssetUrl(
    isSafeImageSrc(safeSettings.aboutImageUrl)
      ? safeSettings.aboutImageUrl
      : DEFAULT_SITE_SETTINGS.aboutImageUrl
  );
  const safeTelegramUrl = isSafeExternalUrl(safeSettings.telegramUrl)
    ? safeSettings.telegramUrl
    : DEFAULT_SITE_SETTINGS.telegramUrl;
  const safePhoneHref = isSafeTelHref(safeSettings.phoneHref)
    ? safeSettings.phoneHref
    : DEFAULT_SITE_SETTINGS.phoneHref;

  return (
    <main className="mx-auto max-w-[1320px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-[#9D7B38]">
          {safeSettings.siteName || 'IMPERIYA TRAVEL.UZ'}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.pages.aboutPageTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-[#55555D]">{t.pages.aboutPageSubtitle}</p>
      </header>

      <section className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-black/10 bg-[#0A0A0B] text-white">
            <div className="aspect-[4/3] w-full overflow-hidden">
              <img src={aboutImageUrl} alt={aboutTitle} className="h-full w-full object-cover" />
            </div>
            <div className="p-5 text-xs text-[#D6D3CC]">
              <p className="flex items-center gap-2 font-semibold text-[#DFC389]">
                <MapPin className="h-3.5 w-3.5" />
                <span>{officeAddress}</span>
              </p>
              <p className="mt-1 text-[#9C9991]">{workingHours}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <h2 className="font-display text-2xl font-semibold text-[#111113]">{aboutTitle}</h2>
          <p className="text-sm leading-relaxed text-[#3A3A40]">{aboutBody}</p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-black/10 bg-white p-5">
              <h3 className="text-sm font-semibold text-[#111113]">
                {t.sections.aboutMissionLabel}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#55555D]">{aboutMission}</p>
            </div>
            <div className="rounded-xl border border-black/10 bg-white p-5">
              <h3 className="text-sm font-semibold text-[#111113]">
                {t.sections.aboutApproachLabel}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#55555D]">{aboutApproach}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={safeTelegramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0A0A0B] px-5 py-3 text-xs font-semibold text-[#DFC389] transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
            >
              <Send className="h-4 w-4" />
              <span>{t.booking.contactTelegramBtn}</span>
            </a>
            <a
              href={safePhoneHref}
              className="inline-flex items-center gap-2 rounded-lg border border-black/15 bg-white px-5 py-3 text-xs font-semibold tabular-nums text-[#111113] hover:border-[#0A0A0B]"
            >
              <Phone className="h-4 w-4" />
              <span>{safeSettings.phoneDisplay}</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/booking')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C8A45D] px-5 py-3 text-xs font-semibold text-[#0A0A0B] hover:bg-[#DFC389]"
            >
              {t.nav.bookNow}
            </button>
          </div>
        </div>
      </section>

      <section className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2">
        {t.whyItems.map((item) => (
          <div key={item.num} className="rounded-xl border border-black/10 bg-white p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#9D7B38]" />
              <span className="font-mono text-xs font-semibold text-[#9D7B38]">{item.num}</span>
              <h3 className="text-base font-semibold text-[#111113]">{item.title}</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#55555D]">{item.body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
