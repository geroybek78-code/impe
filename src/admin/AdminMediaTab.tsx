import { Check, Copy, ImagePlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { deleteAdminMedia, uploadAdminPhoto } from '../lib/api.ts';
import { prepareImageDataUrl } from '../lib/imageUpload.ts';
import type { Language, MediaCategory, MediaItem } from '../shared/types.ts';
import { isSafeImageSrc } from '../shared/validation.ts';

interface AdminMediaTabProps {
  token: string;
  lang: Language;
  mediaItems: MediaItem[];
  onRefresh: () => Promise<void>;
}

export function AdminMediaTab({ token, lang, mediaItems, onRefresh }: AdminMediaTabProps) {
  const [category, setCategory] = useState<MediaCategory>('hotel');
  const [altText, setAltText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      for (const file of files) {
        const dataUrl = await prepareImageDataUrl(file);
        await uploadAdminPhoto(token, dataUrl, {
          category,
          altText: altText || file.name,
        });
      }
      setAltText('');
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const titleLabel =
    lang === 'ru'
      ? 'Медиа-библиотека и загрузки'
      : lang === 'en'
        ? 'Media Library & Uploads'
        : 'Media kutubxona va suratlar';

  return (
    <section className="mt-5 space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-black/10 bg-white p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111113]">{titleLabel}</h2>
          <p className="mt-1 text-xs text-[#6B6A66]">
            {lang === 'ru'
              ? 'Загруженные фотографии автоматически оптимизируются и доступны по URL для туров, отелей и баннеров.'
              : lang === 'en'
                ? 'Uploaded images are compressed automatically and saved for reuse across tours, hotels, offers, and site banners.'
                : "Yuklangan suratlar avtomatik optimallashtiriladi va turlar, mehmonxonalar hamda bannerlarda ishlatish uchun saqlanadi."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MediaCategory)}
            aria-label="Media category"
            className="min-h-[40px] rounded-lg border border-black/15 bg-white px-3 py-2 text-xs"
          >
            <option value="hotel">Hotel</option>
            <option value="tour">Tour</option>
            <option value="destination">Destination</option>
            <option value="offer">Offer</option>
            <option value="site">Site / Logo</option>
            <option value="general">General</option>
          </select>
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Alt text (optional)"
            className="min-h-[40px] rounded-lg border border-black/15 px-3 py-2 text-xs"
          />
          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#0A0A0B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B]">
            <ImagePlus className="h-4 w-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Media'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {mediaItems.length === 0 ? (
        <div className="rounded-xl border border-black/10 bg-white p-10 text-center text-xs text-[#6B6A66]">
          No uploaded media files yet. Upload hotel, tour, or site photos above.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {mediaItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl border border-black/10 bg-white"
            >
              <div className="aspect-[16/10] w-full bg-[#141417]">
                {isSafeImageSrc(item.url) && (
                  <img
                    src={item.url}
                    alt={item.altText || item.filename}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-3 text-xs">
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#9D7B38]">
                    {item.category}
                  </span>
                  <p className="mt-0.5 truncate font-medium text-[#111113]">
                    {item.altText || item.filename}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-[#6B6A66]">{item.url}</p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/8 pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.url)}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded border border-black/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-zinc-100"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-700" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          setError('');
                          try {
                            await deleteAdminMedia(token, item.id);
                            setConfirmDeleteId(null);
                            await onRefresh();
                          } catch (err) {
                            setError((err as Error).message || 'Failed to delete media');
                          }
                        }}
                        className="inline-flex min-h-[32px] items-center rounded bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-800"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex min-h-[32px] items-center rounded border border-black/15 px-2 py-1 text-[11px] font-semibold hover:bg-zinc-100"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete media ${item.filename}`}
                      className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded border border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
