import { Building2, ChevronLeft, ChevronRight, ImagePlus, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { deleteAdminHotel, saveAdminHotel, uploadAdminPhoto } from '../lib/api.ts';
import { prepareImageDataUrl } from '../lib/imageUpload.ts';
import type { Hotel, Language } from '../shared/types.ts';
import { isSafeImageSrc } from '../shared/validation.ts';

interface AdminHotelsTabProps {
  token: string;
  lang: Language;
  hotels: Hotel[];
  onRefresh: () => Promise<void>;
}

const EMPTY_HOTEL: Partial<Hotel> = {
  id: '',
  name: '',
  country: '',
  city: '',
  stars: 5,
  location: '',
  officialWebsite: '',
  descriptionUz: '',
  descriptionRu: '',
  descriptionEn: '',
  photos: [],
  facilities: [],
  isDemo: false,
  isPublished: true,
};

export function AdminHotelsTab({ token, lang, hotels, onRefresh }: AdminHotelsTabProps) {
  const [draft, setDraft] = useState<Partial<Hotel> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [pendingDataUrls, setPendingDataUrls] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [page, setPage] = useState(1);

  const ADMIN_HOTELS_PAGE_SIZE = 18;
  const countries = useMemo(
    () => Array.from(new Set(hotels.map((h) => h.country).filter(Boolean))).sort(),
    [hotels]
  );
  const filteredHotels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotels.filter((h) => {
      if (countryFilter && h.country !== countryFilter) return false;
      if (!q) return true;
      return `${h.name} ${h.country} ${h.city} ${h.location}`.toLowerCase().includes(q);
    });
  }, [hotels, search, countryFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredHotels.length / ADMIN_HOTELS_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedHotels = useMemo(() => {
    const start = (currentPage - 1) * ADMIN_HOTELS_PAGE_SIZE;
    return filteredHotels.slice(start, start + ADMIN_HOTELS_PAGE_SIZE);
  }, [filteredHotels, currentPage]);

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    try {
      const prepared: string[] = [];
      for (const f of files) {
        prepared.push(await prepareImageDataUrl(f));
      }
      setPendingDataUrls((prev) => [...prev, ...prepared]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const uploadedUrls: string[] = [...(draft.photos || [])];
      for (const dataUrl of pendingDataUrls) {
        const url = await uploadAdminPhoto(token, dataUrl, {
          category: 'hotel',
          altText: draft.name || 'Hotel photo',
        });
        uploadedUrls.push(url);
      }

      const saved = await saveAdminHotel(
        token,
        {
          ...draft,
          photos: uploadedUrls,
        },
        isNew
      );
      setPendingDataUrls([]);
      setDraft(null);
      setSuccess(`${saved.name} saved.`);
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setListError('');
    try {
      await deleteAdminHotel(token, id);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setListError((err as Error).message || 'Failed to delete hotel');
    }
  };

  const titleLabel =
    lang === 'ru'
      ? 'Управление отелями'
      : lang === 'en'
        ? 'Hotel Management'
        : 'Mehmonxonalarni boshqarish';
  const addLabel =
    lang === 'ru' ? 'Добавить отель' : lang === 'en' ? 'Add Hotel' : "Yangi mehmonxona qo'shish";

  return (
    <section className="mt-5 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111113]">{titleLabel}</h2>
          <p className="text-xs text-[#6B6A66]">
            {lang === 'ru'
              ? 'Список отелей с фотографиями, удобствами и публикацией на сайте.'
              : lang === 'en'
                ? 'Manage hotels, star ratings, photos, facilities, and published visibility.'
                : "Mehmonxonalar, yulduzlar, suratlar, qulayliklar va nashr holatini boshqaring."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setDraft({ ...EMPTY_HOTEL });
            setPendingDataUrls([]);
            setError('');
            setSuccess('');
          }}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-4 py-2 text-xs font-semibold text-[#0A0A0B] hover:bg-[#DFC389]"
        >
          <Plus className="h-4 w-4" />
          <span>{addLabel}</span>
        </button>
      </div>

      {success && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          {success}
        </div>
      )}

      {listError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {listError}
        </div>
      )}

      {draft && (
        <form onSubmit={handleSave} className="rounded-xl border border-[#C8A45D] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-black/10 pb-3">
            <h3 className="font-display text-lg font-semibold text-[#111113]">
              {isNew ? addLabel : `Edit: ${draft.name}`}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="text-xs font-semibold text-[#6B6A66] hover:text-[#111113]"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium">Hotel Name *</label>
              <input
                type="text"
                required
                value={draft.name || ''}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Country *</label>
              <input
                type="text"
                required
                value={draft.country || ''}
                onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">City *</label>
              <input
                type="text"
                required
                value={draft.city || ''}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Stars (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={draft.stars ?? 5}
                onChange={(e) => setDraft({ ...draft, stars: Number(e.target.value) })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium">Location / Address</label>
              <input
                type="text"
                value={draft.location || ''}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium">Official Website</label>
              <input
                type="url"
                value={draft.officialWebsite || ''}
                onChange={(e) => setDraft({ ...draft, officialWebsite: e.target.value })}
                placeholder="https://..."
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium">Description (UZ)</label>
              <textarea
                rows={2}
                value={draft.descriptionUz || ''}
                onChange={(e) => setDraft({ ...draft, descriptionUz: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Description (RU)</label>
              <textarea
                rows={2}
                value={draft.descriptionRu || ''}
                onChange={(e) => setDraft({ ...draft, descriptionRu: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Description (EN)</label>
              <textarea
                rows={2}
                value={draft.descriptionEn || ''}
                onChange={(e) => setDraft({ ...draft, descriptionEn: e.target.value })}
                className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium">Facilities (one per line)</label>
            <textarea
              rows={2}
              value={(draft.facilities || []).join('\n')}
              onChange={(e) => setDraft({ ...draft, facilities: e.target.value.split('\n') })}
              className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
            />
          </div>

          <div className="rounded-lg border border-black/10 bg-[#FAF9F6] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#111113]">
                Photos ({(draft.photos || []).length + pendingDataUrls.length})
              </p>
              <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B]">
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Upload Photos</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoFiles}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              {(draft.photos || []).map((url, idx) => (
                <div key={url} className="relative h-20 w-28 overflow-hidden rounded border border-black/15">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        photos: (draft.photos || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="absolute right-1 top-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] text-white"
                  >
                    ×
                  </button>
                </div>
              ))}
              {pendingDataUrls.map((url, idx) => (
                <div key={idx} className="relative h-20 w-28 overflow-hidden rounded border border-[#C8A45D]">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPendingDataUrls((p) => p.filter((_, i) => i !== idx))}
                    className="absolute right-1 top-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] text-white"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.isPublished !== false}
                onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
              />
              <span>Published on website</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(draft.isDemo)}
                onChange={(e) => setDraft({ ...draft, isDemo: e.target.checked })}
              />
              <span>On Request / Inquiry</span>
            </label>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="min-h-[40px] rounded-lg border border-black/15 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0A0A0B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Hotel'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-black/10 bg-white p-3.5">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B6A66]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search hotel name, city, country..."
            className="w-full rounded-lg border border-black/15 py-2 pl-9 pr-3 text-xs focus:border-[#C8A45D] focus:outline-none"
          />
        </div>
        <select
          value={countryFilter}
          onChange={(e) => {
            setCountryFilter(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-black/15 bg-white px-3 py-2 text-xs"
        >
          <option value="">All countries ({hotels.length})</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pagedHotels.map((hotel) => {
          const cover = hotel.photos.find((p) => isSafeImageSrc(p));
          return (
            <div
              key={hotel.id}
              className="flex flex-col justify-between rounded-xl border border-black/10 bg-white p-4 text-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] text-[#9D7B38]">
                      {hotel.country} · {hotel.city} · {'★'.repeat(hotel.stars)}
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-[#111113]">{hotel.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    {!hotel.isPublished && (
                      <span className="rounded bg-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                        Draft
                      </span>
                    )}
                  </div>
                </div>
                {cover ? (
                  <img
                    src={cover}
                    alt={hotel.name}
                    className="mt-3 h-32 w-full rounded-lg border border-black/10 object-cover"
                  />
                ) : (
                  <div className="mt-3 flex h-24 items-center justify-center rounded-lg border border-dashed border-black/15 bg-[#FAF9F6] text-[#6B6A66]">
                    <Building2 className="h-5 w-5" />
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-black/8 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false);
                    setDraft({ ...hotel });
                    setPendingDataUrls([]);
                    setError('');
                    setSuccess('');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-black hover:text-white"
                >
                  <Pencil className="h-3 w-3" />
                  <span>Edit</span>
                </button>
                {confirmDeleteId === hotel.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDelete(hotel.id)}
                      className="inline-flex min-h-[36px] items-center rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="inline-flex min-h-[36px] items-center rounded-md border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-zinc-100"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(hotel.id)}
                    aria-label={`Delete hotel ${hotel.name}`}
                    className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-black/15 bg-white px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Prev</span>
          </button>
          <span className="font-mono text-xs tabular-nums text-[#55555D]">
            {currentPage} / {totalPages} ({filteredHotels.length})
          </span>
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-black/15 bg-white px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}
