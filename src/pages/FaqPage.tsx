import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language } from '../shared/types.ts';

interface FaqPageProps {
  lang: Language;
  onNavigate: (path: string) => void;
}

export function FaqPage({ lang, onNavigate }: FaqPageProps) {
  const t = TRANSLATIONS[lang];
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <main className="mx-auto max-w-[960px] px-6 py-12 lg:py-16">
      <header className="border-b border-black/10 pb-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111113] sm:text-4xl">
          {t.sections.faqTitle}
        </h1>
        <p className="mt-2 text-sm text-[#55555D]">{t.sections.faqSubtitle}</p>
      </header>

      <div className="mt-8 space-y-4">
        {t.faqItems.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={item.q}
              className="overflow-hidden rounded-xl border border-black/10 bg-white"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-[#111113] hover:bg-[#FAF9F6]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#9D7B38] transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-black/8 px-6 py-4 text-xs leading-relaxed text-[#55555D]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-xl border border-black/10 bg-[#0A0A0B] p-6 text-[#FAF9F6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold">{t.sections.contactTitle}</h2>
          <p className="mt-1 text-xs text-[#B5B3AD]">{t.sections.contactSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/contact')}
          className="rounded-lg bg-[#C8A45D] px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-[#DFC389] whitespace-nowrap shrink-0"
        >
          {t.nav.contact}
        </button>
      </div>
    </main>
  );
}
