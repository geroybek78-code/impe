import { ImagePlus, Pencil, Plus, Tag, Trash2, Upload } from 'lucide-react';
import { useState } from 'react';
import { deleteAdminOffer, saveAdminOffer, uploadAdminPhoto } from '../lib/api.ts';
import { prepareImageDataUrl } from '../lib/imageUpload.ts';
import type { Language, Offer } from '../shared/types.ts';
import { isSafeImageSrc } from '../shared/validation.ts';

interface AdminOffersTabProps {
  token: string;
  lang: Language;
  offers: Offer[];
  onRefresh: () => Promise<void>;
}

const EMPTY_OFFER: Partial<Offer> = {
  id: '',
  titleUz: '',
  titleRu: '',
  titleEn: '',
  badge: 'PREMIUM',
  country: '',
  destination: '',
  discountText: '',
  validUntil: null,
  descriptionUz: '',
  descriptionRu: '',
  descriptionEn: '',
  imageUrl: null,
  tourId: null,
  isPublished: true,
  isDemo: false,
};

export function AdminOffersTab({ token, lang, offers, onRefresh }: AdminOffersTabProps) {
  const [draft, setDraft] = useState<Partial<Offer> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [pendingDataUrl, setPendingDataUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await prepareImageDataUrl(file);
      setPendingDataUrl(dataUrl);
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
      let imageUrl = draft.imageUrl || null;
      if (pendingDataUrl) {
        imageUrl = await uploadAdminPhoto(token, pendingDataUrl, {
          category: 'offer',
          altText: draft.titleUz || 'Offer banner',
        });
      }
      const saved = await saveAdminOffer(
        token,
        {
          ...draft,
          imageUrl,
        },
        isNew
      );
      setPendingDataUrl('');
      setDraft(null);
      setSuccess(`${saved.titleUz} saved.`);
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOffer = async (id: string) => {
    setListError('');
    try {
      await deleteAdminOffer(token, id);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setListError((err as Error).message || 'Failed to delete offer');
    }
  };

  const titleLabel =
    lang === 'ru'
      ? 'Спецпредложения и акции'
      : lang === 'en'
        ? 'Promotional Offers'
        : 'Maxsus takliflar va aksiyalar';
  const addLabel =
    lang === 'ru' ? 'Создать предложение' : lang === 'en' ? 'Add Offer' : "Yangi taklif qo'shish";

  return (
    <section className="mt-5 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111113]">{titleLabel}</h2>
          <p className="text-xs text-[#6B6A66]">
            {lang === 'ru'
              ? 'Управляйте карточками спецпредложений на главной странице.'
              : lang === 'en'
                ? 'Manage promotional offer cards displayed on the Home page.'
                : "Bosh sahifadagi maxsus taklif kartalarini boshqaring."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setDraft({ ...EMPTY_OFFER });
            setPendingDataUrl('');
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
              {isNew ? addLabel : `Edit: ${draft.titleUz}`}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="text-xs font-semibold text-[#6B6A66]"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium">Title (UZ) *</label>
              <input
                type="text"
                required
                value={draft.titleUz || ''}
                onChange={(e) => setDraft({ ...draft, titleUz: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Title (RU)</label>
              <input
                type="text"
                value={draft.titleRu || ''}
                onChange={(e) => setDraft({ ...draft, titleRu: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Title (EN)</label>
              <input
                type="text"
                value={draft.titleEn || ''}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Badge</label>
              <input
                type="text"
                value={draft.badge || ''}
                onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                placeholder="PREMIUM"
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Country</label>
              <input
                type="text"
                value={draft.country || ''}
                onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Destination</label>
              <input
                type="text"
                value={draft.destination || ''}
                onChange={(e) => setDraft({ ...draft, destination: e.target.value })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Discount / Rate Note</label>
              <input
                type="text"
                value={draft.discountText || ''}
                onChange={(e) => setDraft({ ...draft, discountText: e.target.value })}
                placeholder="Price on request"
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Valid Until</label>
              <input
                type="date"
                value={draft.validUntil || ''}
                onChange={(e) => setDraft({ ...draft, validUntil: e.target.value || null })}
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium">Linked Tour ID (optional)</label>
              <input
                type="text"
                value={draft.tourId || ''}
                onChange={(e) => setDraft({ ...draft, tourId: e.target.value || null })}
                placeholder="IMP-001"
                className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
            <textarea
              rows={2}
              placeholder="Description (UZ)"
              value={draft.descriptionUz || ''}
              onChange={(e) => setDraft({ ...draft, descriptionUz: e.target.value })}
              className="w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Description (RU)"
              value={draft.descriptionRu || ''}
              onChange={(e) => setDraft({ ...draft, descriptionRu: e.target.value })}
              className="w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Description (EN)"
              value={draft.descriptionEn || ''}
              onChange={(e) => setDraft({ ...draft, descriptionEn: e.target.value })}
              className="w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {(pendingDataUrl || (draft.imageUrl && isSafeImageSrc(draft.imageUrl))) && (
                <img
                  src={pendingDataUrl || draft.imageUrl || ''}
                  alt=""
                  className="h-14 w-24 rounded border border-black/15 object-cover"
                />
              )}
              <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-black/15 px-3 py-2 text-xs font-semibold">
                <ImagePlus className="h-4 w-4" />
                <span>Upload Image</span>
                <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
              </label>
            </div>

            <div className="flex gap-4 text-xs">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.isPublished !== false}
                  onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
                />
                <span>Published</span>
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
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0A0A0B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save Offer'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="flex flex-col justify-between rounded-xl border border-black/10 bg-white p-4 text-xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#9D7B38]">
                  <Tag className="h-3 w-3" />
                  {offer.badge || 'OFFER'}
                </span>
                <div className="flex gap-1">
                  {!offer.isPublished && (
                    <span className="rounded bg-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                      Draft
                    </span>
                  )}
                </div>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-[#111113]">{offer.titleUz}</h3>
              <p className="mt-1 text-[#6B6A66]">
                {offer.country} {offer.destination ? `· ${offer.destination}` : ''}
              </p>
              {offer.discountText && (
                <p className="mt-1 font-mono font-semibold text-[#111113]">{offer.discountText}</p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-black/8 pt-3">
              <button
                type="button"
                onClick={() => {
                  setIsNew(false);
                  setDraft({ ...offer });
                  setPendingDataUrl('');
                  setError('');
                  setSuccess('');
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-black hover:text-white"
              >
                <Pencil className="h-3 w-3" />
                <span>Edit</span>
              </button>
              {confirmDeleteId === offer.id ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleDeleteOffer(offer.id)}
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
                  onClick={() => setConfirmDeleteId(offer.id)}
                  aria-label={`Delete offer ${offer.titleUz}`}
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-red-200 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
