import { ImagePlus, Newspaper, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { deleteAdminNews, saveAdminNews, uploadAdminPhoto } from '../lib/api.ts';
import { prepareImageDataUrl } from '../lib/imageUpload.ts';
import type { Language, NewsCategory, NewsItem } from '../shared/types.ts';
import { isSafeImageSrc } from '../shared/validation.ts';

interface AdminNewsTabProps {
  token: string;
  lang: Language;
  items: NewsItem[];
  onChanged: () => Promise<void>;
}

const EMPTY_NEWS: Partial<NewsItem> = {
  id: '',
  titleUz: '',
  titleRu: '',
  titleEn: '',
  summaryUz: '',
  summaryRu: '',
  summaryEn: '',
  bodyUz: '',
  bodyRu: '',
  bodyEn: '',
  category: 'news',
  imageUrl: '',
  publishedAt: new Date().toISOString().split('T')[0],
  isPublished: true,
  isDemo: false,
};

export function AdminNewsTab({ token, lang, items, onChanged }: AdminNewsTabProps) {
  const [editing, setEditing] = useState<Partial<NewsItem> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const pickTitle = (item: NewsItem) =>
    (lang === 'ru' ? item.titleRu : lang === 'en' ? item.titleEn : item.titleUz) || item.titleUz;
  const pickSummary = (item: NewsItem) =>
    (lang === 'ru' ? item.summaryRu : lang === 'en' ? item.summaryEn : item.summaryUz) ||
    item.summaryUz;

  const openCreate = () => {
    setIsNew(true);
    setEditing({
      ...EMPTY_NEWS,
      id: `NWS-${Date.now().toString().slice(-6)}`,
      publishedAt: new Date().toISOString().split('T')[0],
    });
    setPendingPhoto('');
    setError('');
  };

  const openEdit = (item: NewsItem) => {
    setIsNew(false);
    setEditing({ ...item });
    setPendingPhoto('');
    setError('');
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await prepareImageDataUrl(file);
      setPendingPhoto(dataUrl);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    try {
      let imageUrl = editing.imageUrl || null;
      if (pendingPhoto) {
        imageUrl = await uploadAdminPhoto(token, pendingPhoto, {
          category: 'general',
          altText: editing.titleEn || editing.titleUz || 'News article cover',
        });
      }
      await saveAdminNews(
        token,
        {
          ...editing,
          imageUrl,
        },
        isNew
      );
      setEditing(null);
      setPendingPhoto('');
      await onChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setListError('');
    try {
      await deleteAdminNews(token, id);
      setConfirmDeleteId(null);
      await onChanged();
    } catch (err) {
      setListError((err as Error).message || 'Yangilikni o‘chirishda xatolik');
    }
  };

  const previewUrl =
    pendingPhoto || (editing?.imageUrl && isSafeImageSrc(editing.imageUrl) ? editing.imageUrl : '');

  return (
    <section className="mt-5 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111113]">
            Yangiliklar va E&apos;lonlar ({items.length})
          </h2>
          <p className="text-xs text-[#6B6A66]">
            Saytning Yangiliklar sahifasi va bosh sahifadagi rasmiy xabarlarni qo&apos;shing yoki tahrirlang.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-4 py-2 text-xs font-semibold text-[#0A0A0B] hover:bg-[#DFC389]"
        >
          <Plus className="h-4 w-4" />
          <span>Yangi yangilik qo&apos;shish</span>
        </button>
      </div>

      {listError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {listError}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-xl border border-[#C8A45D] bg-white p-5"
        >
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <h3 className="font-display text-lg font-semibold text-[#111113]">
              {isNew ? "Yangi yangilik / e'lon yaratish" : `Tahrirlash: ${editing.id}`}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-semibold text-[#6B6A66] hover:text-[#111113]"
            >
              Yopish
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="news-id" className="block text-xs font-medium">
                ID
              </label>
              <input
                id="news-id"
                type="text"
                required
                disabled={!isNew}
                value={editing.id || ''}
                onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono disabled:bg-zinc-100"
              />
            </div>
            <div>
              <label htmlFor="news-cat" className="block text-xs font-medium">
                Turi (Kategoriya)
              </label>
              <select
                id="news-cat"
                value={editing.category || 'news'}
                onChange={(e) => setEditing({ ...editing, category: e.target.value as NewsCategory })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              >
                <option value="news">Yangilik (News)</option>
                <option value="announcement">Rasmiy e&apos;lon (Announcement)</option>
              </select>
            </div>
            <div>
              <label htmlFor="news-date" className="block text-xs font-medium">
                Nashr sanasi
              </label>
              <input
                id="news-date"
                type="date"
                required
                value={(editing.publishedAt || '').slice(0, 10)}
                onChange={(e) => setEditing({ ...editing, publishedAt: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="news-title-uz" className="block text-xs font-medium">
                Sarlavha (UZ) *
              </label>
              <input
                id="news-title-uz"
                type="text"
                required
                value={editing.titleUz || ''}
                onChange={(e) => setEditing({ ...editing, titleUz: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="news-title-ru" className="block text-xs font-medium">
                Заголовок (RU)
              </label>
              <input
                id="news-title-ru"
                type="text"
                value={editing.titleRu || ''}
                onChange={(e) => setEditing({ ...editing, titleRu: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="news-title-en" className="block text-xs font-medium">
                Headline (EN)
              </label>
              <input
                id="news-title-en"
                type="text"
                value={editing.titleEn || ''}
                onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="news-sum-uz" className="block text-xs font-medium">
                Qisqa mazmun (UZ)
              </label>
              <textarea
                id="news-sum-uz"
                rows={2}
                value={editing.summaryUz || ''}
                onChange={(e) => setEditing({ ...editing, summaryUz: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="news-sum-ru" className="block text-xs font-medium">
                Краткое описание (RU)
              </label>
              <textarea
                id="news-sum-ru"
                rows={2}
                value={editing.summaryRu || ''}
                onChange={(e) => setEditing({ ...editing, summaryRu: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="news-sum-en" className="block text-xs font-medium">
                Summary (EN)
              </label>
              <textarea
                id="news-sum-en"
                rows={2}
                value={editing.summaryEn || ''}
                onChange={(e) => setEditing({ ...editing, summaryEn: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="news-body-uz" className="block text-xs font-medium">
                To&apos;liq matn (UZ)
              </label>
              <textarea
                id="news-body-uz"
                rows={4}
                value={editing.bodyUz || ''}
                onChange={(e) => setEditing({ ...editing, bodyUz: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="news-body-ru" className="block text-xs font-medium">
                Полный текст (RU)
              </label>
              <textarea
                id="news-body-ru"
                rows={4}
                value={editing.bodyRu || ''}
                onChange={(e) => setEditing({ ...editing, bodyRu: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="news-body-en" className="block text-xs font-medium">
                Full Article (EN)
              </label>
              <textarea
                id="news-body-en"
                rows={4}
                value={editing.bodyEn || ''}
                onChange={(e) => setEditing({ ...editing, bodyEn: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-black/10 pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-black/15 bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold hover:border-[#0A0A0B]">
                <ImagePlus className="h-4 w-4" />
                <span>Muqova suratini yuklash</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>
              {previewUrl && (
                <div className="flex items-center gap-2">
                  <img
                    src={previewUrl}
                    alt="News cover preview"
                    className="h-12 w-18 rounded border border-black/15 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPendingPhoto('');
                      setEditing({ ...editing, imageUrl: '' });
                    }}
                    className="text-xs text-red-700 underline"
                  >
                    O&apos;chirish
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.isPublished !== false}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                />
                <span>Nashr qilingan (Published)</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isDemo)}
                  onChange={(e) => setEditing({ ...editing, isDemo: e.target.checked })}
                />
                <span>E&apos;lon / So&apos;rov belgisi</span>
              </label>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0A0A0B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{saving ? 'Saqlanmoqda...' : 'Yangilikni saqlash'}</span>
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-black/10 bg-white p-8 text-center text-xs text-[#6B6A66]">
          Hozircha yangiliklar qo&apos;shilmagan.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-black/10 bg-white p-4"
            >
              <div className="flex items-start gap-4">
                {item.imageUrl && isSafeImageSrc(item.imageUrl) ? (
                  <img
                    src={item.imageUrl}
                    alt={pickTitle(item)}
                    className="h-20 w-24 shrink-0 rounded-lg border border-black/10 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-[#141417] text-[#DFC389]">
                    <Newspaper className="h-6 w-6" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono font-semibold text-[#9D7B38]">{item.id}</span>
                    <span className="rounded bg-[#FAF9F6] px-2 py-0.5 font-semibold text-[#111113]">
                      {item.category === 'announcement' ? "E'lon" : 'Yangilik'}
                    </span>
                    <span className="font-mono text-[#6B6A66]">
                      {item.publishedAt.slice(0, 10)}
                    </span>
                    {!item.isPublished && (
                      <span className="rounded bg-zinc-200 px-2 py-0.5 font-semibold text-zinc-700">
                        Qoralama
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-[#111113]">{pickTitle(item)}</h3>
                  {pickSummary(item) && (
                    <p className="mt-1 line-clamp-2 text-xs text-[#55555D]">{pickSummary(item)}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-black/8 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-zinc-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Tahrirlash</span>
                </button>
                {confirmDeleteId === item.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="inline-flex min-h-[36px] items-center rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Tasdiqlash
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-zinc-100"
                    >
                      Bekor
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label={`Delete news ${pickTitle(item)}`}
                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
