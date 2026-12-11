import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language } from '../shared/types.ts';

interface LegalPageProps {
  lang: Language;
  kind: 'privacy' | 'terms';
}

export function LegalPage({ lang, kind }: LegalPageProps) {
  const t = TRANSLATIONS[lang];
  const title = kind === 'privacy' ? t.pages.privacyTitle : t.pages.termsTitle;
  const sections = kind === 'privacy' ? t.pages.privacySections : t.pages.termsSections;

  return (
    <main className="mx-auto max-w-[920px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-[#9D7B38]">
          IMPERIYA TRAVEL.UZ
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {title}
        </h1>
      </header>

      <div className="mt-8 space-y-6">
        {sections.map((section) => (
          <section key={section.title} className="rounded-xl border border-black/10 bg-white p-6">
            <h2 className="text-base font-semibold text-[#111113]">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#55555D]">{section.body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
