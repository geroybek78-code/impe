import { Building2, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { Language, Tour } from '../shared/types.ts';
import { asArray, resolvePublicAssetUrl } from '../shared/validation.ts';

interface HotelMediaFrameProps {
  tour: Tour;
  lang: Language;
  aspectClass?: string;
}

export function HotelMediaFrame({
  tour,
  lang,
  aspectClass = 'aspect-[4/3]',
}: HotelMediaFrameProps) {
  const [imgError, setImgError] = useState(false);
  const t = TRANSLATIONS[lang];
  const safeGallery = asArray(tour.hotelGallery);
  const safePhotos = asArray<string>(tour.hotelPhotos);
  const mainGalleryItem = safeGallery.find((g) => g.isMain) ?? safeGallery[0];
  const primaryPhoto = mainGalleryItem?.url || safePhotos[0];

  if (primaryPhoto && !imgError) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#141417] ${aspectClass}`}>
        <img
          src={resolvePublicAssetUrl(primaryPhoto)}
          alt={mainGalleryItem?.description || `${tour.hotelName} — ${tour.destination}, ${tour.country}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-[#FAF9F6]/90">
          <span>{tour.id}</span>
          <span>{'★'.repeat(tour.hotelStars)}</span>
        </div>
      </div>
    );
  }

  let domain = '';
  try {
    if (tour.officialWebsite) {
      domain = new URL(tour.officialWebsite).hostname.replace(/^www\./, '');
    }
  } catch {
    domain = '';
  }

  return (
    <div
      className={`relative flex w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#141417] via-[#1C1B1F] to-[#0B0B0D] p-5 text-[#FAF9F6] ${aspectClass}`}
    >
      <div className="flex items-start justify-between gap-2 text-[11px] font-mono text-[#DFC389]">
        <span className="tabular-nums tracking-wider">{tour.id}</span>
        <span className="tabular-nums">{'★'.repeat(tour.hotelStars)}</span>
      </div>

      <div className="my-auto py-3">
        <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#C8A45D]/35 bg-[#C8A45D]/10 text-[#DFC389]">
          <Building2 className="h-4 w-4" />
        </div>
        <p className="font-display text-base leading-snug text-[#FAF9F6] line-clamp-2">
          {tour.hotelName}
        </p>
        <p className="mt-1 text-xs text-[#B5B3AD]">
          {tour.hotelLocation}
        </p>
      </div>

      <div className="border-t border-white/10 pt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#B5B3AD]">
        <span className="inline-flex items-center gap-1.5 text-[#DFC389]">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{t.tour.photoPendingTitle}</span>
        </span>
        {domain && <span className="font-mono text-[10px] text-white/55 truncate">{domain}</span>}
      </div>
    </div>
  );
}
