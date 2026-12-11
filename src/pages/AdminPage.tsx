import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminHotelsTab } from '../admin/AdminHotelsTab.tsx';
import { AdminMediaTab } from '../admin/AdminMediaTab.tsx';
import { AdminNewsTab } from '../admin/AdminNewsTab.tsx';
import { AdminOffersTab } from '../admin/AdminOffersTab.tsx';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '../integrations/supabase/client.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import {
  changeAdminPasswordApi,
  claimAdminPassword,
  deleteAdminDestination,
  deleteAdminReview,
  deleteAdminTour,
  downloadAdminBookingsCsv,
  downloadProjectSourceZip,
  fetchAdminBookings,
  fetchAdminHotels,
  fetchAdminMedia,
  fetchAdminNews,
  fetchAdminOffers,
  fetchAdminReviews,
  fetchAdminStats,
  fetchAdminStatus,
  fetchAdminTours,
  fetchDestinations,
  fetchSiteSettings,
  loginAdmin,
  logoutAdmin,
  patchAdminBookingStatus,
  patchAdminReviewApproval,
  saveAdminDestination,
  saveAdminReview,
  saveAdminSiteSettings,
  saveAdminTour,
  uploadAdminPhoto,
} from '../lib/api.ts';
import { prepareImageDataUrl } from '../lib/imageUpload.ts';
import type {
  AdminStats,
  Booking,
  BookingStatus,
  Destination,
  Hotel,
  HotelPhotoItem,
  Language,
  MealPlan,
  MediaItem,
  NewsItem,
  Offer,
  PaginatedToursResponse,
  PublicationStatus,
  Review,
  SiteSettings,
  Tour,
} from '../shared/types.ts';
import {
  asArray,
  DEFAULT_SITE_SETTINGS,
  formatPriceLabel,
  isSafeImageSrc,
  normalizePaginatedToursResponse,
  normalizeSiteSettings,
} from '../shared/validation.ts';

interface AdminPageProps {
  lang: Language;
  siteSettings?: SiteSettings;
  onSiteSettingsChange?: (settings: SiteSettings) => void;
  onNavigate: (path: string) => void;
}

type AdminTab =
  | 'tours'
  | 'pricing'
  | 'hotels'
  | 'offers'
  | 'news'
  | 'bookings'
  | 'destinations'
  | 'reviews'
  | 'media'
  | 'site';

interface EditableGalleryItem extends HotelPhotoItem {
  pendingDataUrl?: string;
}

type EditableTourDraft = Omit<Partial<Tour>, 'hotelGallery'> & {
  hotelGallery?: EditableGalleryItem[];
};

const EMPTY_TOUR: EditableTourDraft = {
  id: '',
  title: '',
  country: '',
  destination: '',
  hotelName: '',
  hotelStars: 5,
  hotelPhotos: [],
  hotelGallery: [],
  hotelLocation: '',
  latitude: 0,
  longitude: 0,
  officialWebsite: '',
  durationNights: 7,
  departureCity: 'Toshkent (TAS)',
  departureDate: null,
  returnDate: null,
  availableDates: [],
  availablePlaces: null,
  price: null,
  priceUsd: null,
  priceUzs: null,
  pricePerPerson: null,
  priceForTwo: null,
  priceValidUntil: null,
  lastVerifiedAt: null,
  supplierInfo: null,
  currency: 'USD',
  priceStatus: 'on_request',
  mealPlan: 'BB',
  flightInfo: null,
  transferInfo: null,
  insuranceInfo: null,
  facilities: [],
  includedServices: [],
  excludedServices: [],
  descriptionUz: '',
  descriptionRu: '',
  descriptionEn: '',
  verificationStatus: 'unverified',
  publicationStatus: 'published',
  isAvailable: true,
  isFeatured: false,
  isSpecialOffer: false,
  specialOfferNote: null,
  sourceNote: 'Administrator tomonidan kiritildi',
};

function getTodayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function buildEditableGallery(tour: Partial<Tour>): EditableGalleryItem[] {
  if (tour.hotelGallery && tour.hotelGallery.length > 0) {
    return tour.hotelGallery.map((g, idx) => ({
      url: g.url,
      description: g.description || '',
      isMain: idx === 0 ? Boolean(g.isMain ?? true) : Boolean(g.isMain),
    }));
  }
  return (tour.hotelPhotos || []).map((url, idx) => ({
    url,
    description: '',
    isMain: idx === 0,
  }));
}

export function AdminPage({
  lang,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onSiteSettingsChange,
  onNavigate,
}: AdminPageProps) {
  const tAdmin = TRANSLATIONS[lang].admin;
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    envOverride: boolean;
    supabaseAuthEnabled?: boolean;
    supabaseSchemaReady?: boolean;
    storageMode?: string;
  } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loginMode, setLoginMode] = useState<'supabase' | 'passcode'>('passcode');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('tours');
  const [stats, setStats] = useState<AdminStats | null>(null);

  // Tours tab state
  const [tourQuery, setTourQuery] = useState('');
  const [tourVerifFilter, setTourVerifFilter] = useState<'' | 'verified' | 'unverified'>('');
  const [tourAvailFilter, setTourAvailFilter] = useState<'' | 'available' | 'unavailable'>('');
  const [tourPage, setTourPage] = useState(1);
  const [toursResp, setToursResp] = useState<PaginatedToursResponse | null>(null);
  const [editingTour, setEditingTour] = useState<EditableTourDraft | null>(null);
  const [isNewTour, setIsNewTour] = useState(false);
  const [tourFormError, setTourFormError] = useState('');
  const [tourListError, setTourListError] = useState('');
  const [confirmDeleteTourId, setConfirmDeleteTourId] = useState<string | null>(null);
  const [tourSaveSuccess, setTourSaveSuccess] = useState('');
  const [savingTour, setSavingTour] = useState(false);
  const [preparingPhotos, setPreparingPhotos] = useState(false);

  // Quick Pricing inline drafts
  const [priceEdits, setPriceEdits] = useState<
    Record<
      string,
      {
        price: string;
        pricePerPerson: string;
        priceForTwo: string;
        currency: 'USD' | 'EUR' | 'UZS';
        verificationStatus: 'verified' | 'unverified';
        priceValidUntil: string;
        lastVerifiedAt: string;
        supplierInfo: string;
      }
    >
  >({});
  const [quickSavingId, setQuickSavingId] = useState<string | null>(null);

  // Bookings, Destinations, Reviews
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingQuery, setBookingQuery] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatus | ''>('');
  const [exportingCsv, setExportingCsv] = useState(false);

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);

  // Review editor state
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [revAuthor, setRevAuthor] = useState('');
  const [revTourId, setRevTourId] = useState('IMP-001');
  const [revBookingCode, setRevBookingCode] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revDestNote, setRevDestNote] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revPhotoUrl, setRevPhotoUrl] = useState<string>('');
  const [revPendingDataUrl, setRevPendingDataUrl] = useState<string>('');
  const [revApproved, setRevApproved] = useState(true);
  const [revFormError, setRevFormError] = useState('');
  const [revListError, setRevListError] = useState('');
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [savingReview, setSavingReview] = useState(false);

  // Site settings & Password change state
  const [siteDraft, setSiteDraft] = useState<SiteSettings>(siteSettings);
  const [pendingHeroPhoto, setPendingHeroPhoto] = useState('');
  const [pendingAboutPhoto, setPendingAboutPhoto] = useState('');
  const [pendingLogoPhoto, setPendingLogoPhoto] = useState('');
  const [savingSite, setSavingSite] = useState(false);
  const [siteSaveMsg, setSiteSaveMsg] = useState('');
  const [siteSaveErr, setSiteSaveErr] = useState('');

  const [currentAdminPw, setCurrentAdminPw] = useState('');
  const [newAdminPw, setNewAdminPw] = useState('');
  const [confirmNewAdminPw, setConfirmNewAdminPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  // Destination add/edit state
  const [destIsNew, setDestIsNew] = useState(true);
  const [destId, setDestId] = useState('');
  const [destCountry, setDestCountry] = useState('');
  const [destCity, setDestCity] = useState('');
  const [destRegion, setDestRegion] = useState('');
  const [destCategory, setDestCategory] = useState('');
  const [destDescUz, setDestDescUz] = useState('');
  const [destDescRu, setDestDescRu] = useState('');
  const [destDescEn, setDestDescEn] = useState('');
  const [destCoverUrl, setDestCoverUrl] = useState('');
  const [destPendingCover, setDestPendingCover] = useState('');
  const [destIsPopular, setDestIsPopular] = useState(true);
  const [savingDest, setSavingDest] = useState(false);
  const [destError, setDestError] = useState('');
  const [confirmDeleteDestId, setConfirmDeleteDestId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAdminStatus()
      .then(async (status) => {
        if (cancelled) return;
        setAuthStatus(status);
        if (!status.supabaseAuthEnabled) {
          setLoginMode('passcode');
        }
        if (status.supabaseAuthEnabled && isSupabaseConfigured) {
          const sb = getSupabaseBrowserClient();
          const sessionRes = sb ? await sb.auth.getSession() : null;
          const accessToken = sessionRes?.data.session?.access_token;
          if (accessToken && !cancelled) {
            try {
              await fetchAdminStats(accessToken);
              if (!cancelled) setToken(accessToken);
            } catch {
              await sb?.auth.signOut().catch(() => {});
            }
          }
        }
      })
      .catch(console.error);
    return () => {
      cancelled = true;
    };
  }, []);

  const loadDashboardData = useCallback(
    async (authToken: string) => {
      try {
        const [s, tr, bk, ds, rv, st, htl, off, nws, med] = await Promise.all([
          fetchAdminStats(authToken),
          fetchAdminTours(authToken, {
            q: tourQuery || undefined,
            verificationStatus: tourVerifFilter || undefined,
            availability: tourAvailFilter || undefined,
            page: tourPage,
            limit: 15,
          }),
          fetchAdminBookings(authToken, {
            q: bookingQuery || undefined,
            status: bookingStatusFilter || undefined,
          }),
          fetchDestinations(),
          fetchAdminReviews(authToken),
          fetchSiteSettings(),
          fetchAdminHotels(authToken).catch(() => []),
          fetchAdminOffers(authToken).catch(() => []),
          fetchAdminNews(authToken).catch(() => []),
          fetchAdminMedia(authToken).catch(() => []),
        ]);
        const safeToursResp = normalizePaginatedToursResponse(tr, 15);
        setStats(s);
        setToursResp(safeToursResp);
        setBookings(asArray(bk));
        setDestinations(asArray(ds));
        setReviews(asArray(rv));
        setSiteDraft(normalizeSiteSettings(st));
        setHotels(asArray(htl));
        setOffers(asArray(off));
        setNewsItems(asArray(nws));
        setMediaItems(asArray(med));

        const nextEdits: typeof priceEdits = {};
        for (const item of safeToursResp.items) {
          nextEdits[item.id] = {
            price: item.price !== null ? String(item.price) : '',
            pricePerPerson: item.pricePerPerson !== null ? String(item.pricePerPerson) : '',
            priceForTwo: item.priceForTwo !== null ? String(item.priceForTwo) : '',
            currency: item.currency,
            verificationStatus: item.verificationStatus,
            priceValidUntil: item.priceValidUntil || '',
            lastVerifiedAt: item.lastVerifiedAt || '',
            supplierInfo: item.supplierInfo || '',
          };
        }
        setPriceEdits(nextEdits);
      } catch (err) {
        const msg = (err as Error).message || '';
        if (
          msg.includes('401') ||
          msg.includes('403') ||
          msg.toLowerCase().includes('unauthorized')
        ) {
          setToken(null);
        }
      }
    },
    [tourPage, tourQuery, tourVerifFilter, tourAvailFilter, bookingQuery, bookingStatusFilter]
  );

  useEffect(() => {
    if (token) {
      loadDashboardData(token);
    }
  }, [token, loadDashboardData]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const usingSupabaseAuth =
      Boolean(authStatus?.supabaseAuthEnabled && isSupabaseConfigured) && loginMode === 'supabase';

    if (usingSupabaseAuth) {
      const sb = getSupabaseBrowserClient();
      if (!sb) {
        setAuthError('Supabase Auth sozlanmagan.');
        return;
      }
      setAuthLoading(true);
      try {
        const { data, error } = await sb.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error || !data.session?.access_token) {
          throw new Error(error?.message || 'Email yoki parol noto‘g‘ri.');
        }
        await fetchAdminStats(data.session.access_token);
        setToken(data.session.access_token);
        setPassword('');
      } catch (err) {
        await sb.auth.signOut().catch(() => {});
        setAuthError((err as Error).message);
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    if (!username.trim()) {
      setAuthError('Admin username kiriting (masalan: impe).');
      return;
    }

    if (!authStatus?.configured) {
      if (password.length < 8) {
        setAuthError('Parol kamida 8 ta belgidan iborat bo‘lishi kerak.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Parollar mos kelmadi.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      const res = authStatus?.configured
        ? await loginAdmin(password, username.trim())
        : await claimAdminPassword(password, username.trim());
      setToken(res.token);
      setAuthStatus({
        configured: true,
        envOverride: authStatus?.envOverride ?? false,
        supabaseAuthEnabled: authStatus?.supabaseAuthEnabled,
        supabaseSchemaReady: authStatus?.supabaseSchemaReady,
        storageMode: authStatus?.storageMode,
      });
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await logoutAdmin(token).catch(() => {});
    }
    const sb = getSupabaseBrowserClient();
    if (sb) {
      await sb.auth.signOut().catch(() => {});
    }
    setToken(null);
  };

  const openEditorForTour = (tour: Tour) => {
    setIsNewTour(false);
    setEditingTour({
      ...tour,
      hotelGallery: buildEditableGallery(tour),
    });
    setTourFormError('');
    setTourSaveSuccess('');
    setActiveTab('tours');
  };

  const handleMultiPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !editingTour) return;
    setPreparingPhotos(true);
    setTourFormError('');
    try {
      const prepared: EditableGalleryItem[] = [];
      for (const file of files) {
        const dataUrl = await prepareImageDataUrl(file);
        prepared.push({
          url: dataUrl,
          pendingDataUrl: dataUrl,
          description: '',
          isMain: false,
        });
      }
      setEditingTour((prev) => {
        if (!prev) return prev;
        const current = prev.hotelGallery || [];
        const hasMain = current.some((g) => g.isMain);
        const merged = [...current, ...prepared].map((item, idx) => ({
          ...item,
          isMain: hasMain ? item.isMain : idx === 0,
        }));
        return {
          ...prev,
          hotelGallery: merged,
        };
      });
    } catch (err) {
      setTourFormError((err as Error).message);
    } finally {
      setPreparingPhotos(false);
      e.target.value = '';
    }
  };

  const handleReplacePhoto = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingTour) return;
    setPreparingPhotos(true);
    setTourFormError('');
    try {
      const dataUrl = await prepareImageDataUrl(file);
      setEditingTour((prev) => {
        if (!prev) return prev;
        const next = [...(prev.hotelGallery || [])];
        if (!next[index]) return prev;
        next[index] = {
          ...next[index],
          url: dataUrl,
          pendingDataUrl: dataUrl,
        };
        return { ...prev, hotelGallery: next };
      });
    } catch (err) {
      setTourFormError((err as Error).message);
    } finally {
      setPreparingPhotos(false);
      e.target.value = '';
    }
  };

  const handleSetMainPhoto = (index: number) => {
    if (!editingTour) return;
    const current = [...(editingTour.hotelGallery || [])];
    if (!current[index]) return;
    const chosen = current[index];
    const reordered = [chosen, ...current.filter((_, i) => i !== index)].map((item, idx) => ({
      ...item,
      isMain: idx === 0,
    }));
    setEditingTour({ ...editingTour, hotelGallery: reordered });
  };

  const handleMovePhoto = (index: number, delta: -1 | 1) => {
    if (!editingTour) return;
    const current = [...(editingTour.hotelGallery || [])];
    const target = index + delta;
    if (target < 0 || target >= current.length) return;
    [current[index], current[target]] = [current[target], current[index]];
    const normalized = current.map((item, idx) => ({
      ...item,
      isMain: idx === 0,
    }));
    setEditingTour({ ...editingTour, hotelGallery: normalized });
  };

  const handleRemovePhoto = (index: number) => {
    if (!editingTour) return;
    const next = (editingTour.hotelGallery || [])
      .filter((_, i) => i !== index)
      .map((item, idx) => ({
        ...item,
        isMain: item.isMain && idx === 0 ? true : idx === 0 && !(editingTour.hotelGallery || []).some((g, j) => j !== index && g.isMain),
      }));
    if (next.length > 0 && !next.some((g) => g.isMain)) {
      next[0].isMain = true;
    }
    setEditingTour({ ...editingTour, hotelGallery: next });
  };

  const handlePhotoDescriptionChange = (index: number, description: string) => {
    if (!editingTour) return;
    const next = [...(editingTour.hotelGallery || [])];
    if (!next[index]) return;
    next[index] = { ...next[index], description };
    setEditingTour({ ...editingTour, hotelGallery: next });
  };

  const handleSaveTour = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingTour) return;
    setTourFormError('');
    setTourSaveSuccess('');
    setSavingTour(true);

    try {
      const stagedGallery = editingTour.hotelGallery || [];
      const finalizedGallery: HotelPhotoItem[] = [];

      for (const item of stagedGallery) {
        let finalUrl = item.url;
        if (item.pendingDataUrl) {
          finalUrl = await uploadAdminPhoto(token, item.pendingDataUrl);
        }
        finalizedGallery.push({
          url: finalUrl,
          description: item.description.trim(),
          isMain: Boolean(item.isMain),
        });
      }

      const payload: Partial<Tour> = {
        ...editingTour,
        hotelGallery: finalizedGallery,
        hotelPhotos: finalizedGallery.map((g) => g.url),
      };

      const saved = await saveAdminTour(token, payload, isNewTour);
      setEditingTour({
        ...saved,
        hotelGallery: buildEditableGallery(saved),
      });
      setIsNewTour(false);
      setTourSaveSuccess(`${saved.id} (${saved.hotelName}) ma'lumotlari saqlandi va saytda yangilandi.`);
      await loadDashboardData(token);
    } catch (err) {
      setTourFormError((err as Error).message);
    } finally {
      setSavingTour(false);
    }
  };

  const handleQuickPriceSave = async (tour: Tour) => {
    if (!token) return;
    const draft = priceEdits[tour.id];
    if (!draft) return;
    setQuickSavingId(tour.id);
    try {
      await saveAdminTour(
        token,
        {
          ...tour,
          price: draft.price === '' ? null : Number(draft.price),
          pricePerPerson: draft.pricePerPerson === '' ? null : Number(draft.pricePerPerson),
          priceForTwo: draft.priceForTwo === '' ? null : Number(draft.priceForTwo),
          currency: draft.currency,
          verificationStatus: draft.verificationStatus,
          priceValidUntil: draft.priceValidUntil || null,
          lastVerifiedAt:
            draft.lastVerifiedAt || (draft.verificationStatus === 'verified' ? getTodayIso() : null),
          supplierInfo: draft.supplierInfo || null,
        },
        false
      );
      await loadDashboardData(token);
    } catch (err) {
      setTourFormError((err as Error).message);
    } finally {
      setQuickSavingId(null);
    }
  };

  const handleToggleAvailability = async (tour: Tour) => {
    if (!token) return;
    await saveAdminTour(token, { ...tour, isAvailable: !tour.isAvailable }, false);
    await loadDashboardData(token);
  };

  const handleDeleteTour = async (id: string) => {
    if (!token) return;
    setTourListError('');
    try {
      await deleteAdminTour(token, id);
      setConfirmDeleteTourId(null);
      if (editingTour?.id === id) {
        setEditingTour(null);
      }
      await loadDashboardData(token);
    } catch (err) {
      setTourListError((err as Error).message || 'Turni o‘chirishda xatolik yuz berdi');
      setConfirmDeleteTourId(null);
    }
  };

  const handleBookingStatusChange = async (id: string, status: BookingStatus) => {
    if (!token) return;
    await patchAdminBookingStatus(token, id, status);
    await loadDashboardData(token);
  };

  const handleExportBookingsCsv = async () => {
    if (!token) return;
    setExportingCsv(true);
    try {
      await downloadAdminBookingsCsv(token, {
        q: bookingQuery || undefined,
        status: bookingStatusFilter || undefined,
      });
    } finally {
      setExportingCsv(false);
    }
  };

  const handleReviewToggle = async (id: string, isApproved: boolean) => {
    if (!token) return;
    await patchAdminReviewApproval(token, id, isApproved);
    await loadDashboardData(token);
  };

  const openNewReviewForm = () => {
    setEditingReviewId(null);
    setRevAuthor('');
    setRevTourId('IMP-001');
    setRevBookingCode('');
    setRevRating(5);
    setRevDestNote('');
    setRevComment('');
    setRevPhotoUrl('');
    setRevPendingDataUrl('');
    setRevApproved(true);
    setRevFormError('');
    setReviewFormOpen(true);
  };

  const openEditReviewForm = (r: Review) => {
    setEditingReviewId(r.id);
    setRevAuthor(r.authorName);
    setRevTourId(r.tourId);
    setRevBookingCode(r.bookingCode);
    setRevRating(r.rating);
    setRevDestNote(r.destinationNote || '');
    setRevComment(r.comment);
    setRevPhotoUrl(r.photoUrl || '');
    setRevPendingDataUrl('');
    setRevApproved(r.isApproved);
    setRevFormError('');
    setReviewFormOpen(true);
  };

  const handleReviewPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await prepareImageDataUrl(file);
      setRevPendingDataUrl(dataUrl);
    } catch (err) {
      setRevFormError((err as Error).message);
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setRevFormError('');
    setSavingReview(true);
    try {
      let finalPhotoUrl: string | null = revPhotoUrl || null;
      if (revPendingDataUrl) {
        finalPhotoUrl = await uploadAdminPhoto(token, revPendingDataUrl);
      }
      await saveAdminReview(
        token,
        {
          authorName: revAuthor,
          tourId: revTourId,
          bookingCode: revBookingCode,
          rating: revRating,
          destinationNote: revDestNote || null,
          comment: revComment,
          photoUrl: finalPhotoUrl,
          isApproved: revApproved,
        },
        editingReviewId || undefined
      );
      setReviewFormOpen(false);
      await loadDashboardData(token);
    } catch (err) {
      setRevFormError((err as Error).message);
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!token) return;
    setRevListError('');
    try {
      await deleteAdminReview(token, id);
      setConfirmDeleteReviewId(null);
      await loadDashboardData(token);
    } catch (err) {
      setRevListError((err as Error).message || 'Sharhni o‘chirishda xatolik');
    }
  };

  const handleSitePhotoSelect = async (
    target: 'hero' | 'about' | 'logo',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await prepareImageDataUrl(file);
      if (target === 'hero') setPendingHeroPhoto(dataUrl);
      else if (target === 'about') setPendingAboutPhoto(dataUrl);
      else setPendingLogoPhoto(dataUrl);
    } catch (err) {
      setSiteSaveErr((err as Error).message);
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSiteSaveErr('');
    setSiteSaveMsg('');
    setSavingSite(true);
    try {
      let heroImageUrl = siteDraft.heroImageUrl;
      let aboutImageUrl = siteDraft.aboutImageUrl;
      let logoUrl = siteDraft.logoUrl || '';
      if (pendingHeroPhoto) {
        heroImageUrl = await uploadAdminPhoto(token, pendingHeroPhoto, { category: 'site', altText: 'Hero background' });
      }
      if (pendingAboutPhoto) {
        aboutImageUrl = await uploadAdminPhoto(token, pendingAboutPhoto, { category: 'site', altText: 'About photo' });
      }
      if (pendingLogoPhoto) {
        logoUrl = await uploadAdminPhoto(token, pendingLogoPhoto, { category: 'site', altText: 'Brand logo' });
      }
      const saved = await saveAdminSiteSettings(token, {
        ...siteDraft,
        heroImageUrl,
        aboutImageUrl,
        logoUrl,
      });
      setSiteDraft(saved);
      setPendingHeroPhoto('');
      setPendingAboutPhoto('');
      setPendingLogoPhoto('');
      onSiteSettingsChange?.(saved);
      setSiteSaveMsg('Sayt matnlari, SEO, logotip va aloqa kanallari saqlandi.');
    } catch (err) {
      setSiteSaveErr((err as Error).message);
    } finally {
      setSavingSite(false);
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPwErr('');
    setPwMsg('');
    if (newAdminPw.length < 8) {
      setPwErr('Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    if (newAdminPw !== confirmNewAdminPw) {
      setPwErr('Yangi parol va tasdiqlash mos kelmadi.');
      return;
    }
    setChangingPw(true);
    try {
      const res = await changeAdminPasswordApi(token, currentAdminPw, newAdminPw);
      setToken(res.token);
      setCurrentAdminPw('');
      setNewAdminPw('');
      setConfirmNewAdminPw('');
      setPwMsg('Administrator paroli muvaffaqiyatli yangilandi.');
    } catch (err) {
      setPwErr((err as Error).message);
    } finally {
      setChangingPw(false);
    }
  };

  const resetDestForm = () => {
    setDestIsNew(true);
    setDestId('');
    setDestCountry('');
    setDestCity('');
    setDestRegion('');
    setDestCategory('');
    setDestDescUz('');
    setDestDescRu('');
    setDestDescEn('');
    setDestCoverUrl('');
    setDestPendingCover('');
    setDestIsPopular(true);
    setDestError('');
  };

  const startEditDestination = (d: Destination) => {
    setDestIsNew(false);
    setDestId(d.id);
    setDestCountry(d.country);
    setDestCity(d.city);
    setDestRegion(d.region);
    setDestCategory(d.category);
    setDestDescUz(d.descriptionUz || '');
    setDestDescRu(d.descriptionRu || '');
    setDestDescEn(d.descriptionEn || '');
    setDestCoverUrl(d.coverImageUrl || '');
    setDestPendingCover('');
    setDestIsPopular(d.isPopular);
    setDestError('');
  };

  const handleDestCoverSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDestError('');
    try {
      const dataUrl = await prepareImageDataUrl(file);
      setDestPendingCover(dataUrl);
    } catch (err) {
      setDestError((err as Error).message);
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setDestError('');
    setSavingDest(true);
    try {
      let coverImageUrl = destCoverUrl || null;
      if (destPendingCover) {
        coverImageUrl = await uploadAdminPhoto(token, destPendingCover, {
          category: 'destination',
          altText: `${destCity}, ${destCountry}`,
        });
      }
      await saveAdminDestination(
        token,
        {
          id: destId,
          country: destCountry,
          city: destCity,
          region: destRegion || 'Global',
          category: destCategory || 'Luxury Travel',
          descriptionUz: destDescUz,
          descriptionRu: destDescRu,
          descriptionEn: destDescEn,
          coverImageUrl,
          isPopular: destIsPopular,
        },
        destIsNew
      );
      resetDestForm();
      await loadDashboardData(token);
    } catch (err) {
      setDestError((err as Error).message);
    } finally {
      setSavingDest(false);
    }
  };

  if (!authStatus) {
    return (
      <main className="mx-auto max-w-md px-6 py-20 text-center text-sm text-[#55555D]">
        Admin xavfsizlik holati tekshirilmoqda...
      </main>
    );
  }

  if (!token) {
    const isClaimMode = !authStatus.configured;
    const isStaticHost = authStatus.storageMode === 'static-preview';

    return (
      <main className="mx-auto max-w-md px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-xl border border-black/10 bg-white p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#0A0A0B] text-[#DFC389]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#111113]">
                {isClaimMode ? 'Admin Parolni O‘rnatish' : 'Admin Panelga Kirish'}
              </h1>
              <p className="text-xs text-[#6B6A66]">IMPERIYA TRAVEL.UZ</p>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#55555D]">
            {isStaticHost
              ? "GitHub Pages faqat sayt ko'rinishi uchun statik rejimda ishlaydi. Admin o'zgarishlari hamma foydalanuvchiga saqlanishi uchun Vercel + Supabase muhitidan kiring."
              : isClaimMode
                ? "Birinchi marta kirishda admin username va parolini o'rnating. Parol serverda scrypt algoritmi bilan xavfsiz xeshlanadi."
                : 'Turlar, narxlar, suratlar va bronlarni boshqarish uchun admin username va parolingizni kiriting.'}
          </p>

          <form onSubmit={handleClaimOrLogin} className="mt-5 space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-xs font-medium text-[#111113]">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="impe"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-black/15 px-3.5 py-2.5 text-sm focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#111113]">
                Administrator Paroli
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-black/15 px-3.5 py-2.5 text-sm focus:border-[#C8A45D] focus:outline-none"
              />
            </div>

            {isClaimMode && (
              <div>
                <label htmlFor="admin-confirm" className="block text-xs font-medium text-[#111113]">
                  Parolni Tasdiqlang
                </label>
                <input
                  id="admin-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-black/15 px-3.5 py-2.5 text-sm focus:border-[#C8A45D] focus:outline-none"
                />
              </div>
            )}

            {authError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="min-h-[46px] w-full rounded-lg bg-[#0A0A0B] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
            >
              {authLoading
                ? '...'
                : isClaimMode
                  ? 'Parolni saqlash va kirish'
                  : 'Tizimga kirish'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-black/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#111113] sm:text-3xl">
            {tAdmin.title}
          </h1>
          <p className="mt-1 text-xs text-[#6B6A66]">{tAdmin.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              downloadProjectSourceZip().catch(console.error);
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-black/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#111113] hover:border-[#0A0A0B]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>ZIP</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/deliverables')}
            className="min-h-[40px] rounded-lg border border-black/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#111113] hover:border-[#0A0A0B]"
          >
            {tAdmin.guide}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{tAdmin.logout}</span>
          </button>
        </div>
      </div>

      {authStatus?.storageMode === 'local-preview' && (
        <div
          data-testid="admin-storage-warning"
          className="mt-4 rounded-xl border border-black/10 bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#55555D]"
        >
          <strong>Saqlash rejimi:</strong> O‘zgarishlar hozir{' '}
          <code className="font-mono">data/imperiya.db</code> da saqlanmoqda.
        </div>
      )}

      {/* KPI Strip */}
      {stats && (
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-7 sm:gap-4">
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <p className="text-xs text-[#6B6A66]">{tAdmin.kpis.totalTours}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111113]">
              {stats.totalTours}
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B6A66]">
              Verified: {stats.verifiedTours}
            </p>
          </div>
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <p className="text-xs text-[#6B6A66]">{tAdmin.kpis.activeTours}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#15803D]">
              {stats.availableTours}
            </p>
          </div>
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <p className="text-xs text-[#6B6A66]">{tAdmin.kpis.unavailableTours}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#9D7B38]">
              {stats.unavailableTours}
            </p>
          </div>
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <p className="text-xs text-[#6B6A66]">{tAdmin.kpis.bookings}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111113]">
              {stats.totalBookings}{' '}
              <span className="text-xs font-normal text-[#9D7B38]">({stats.newBookings})</span>
            </p>
          </div>
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <p className="text-xs text-[#6B6A66]">{tAdmin.kpis.hotels}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111113]">
              {stats.totalHotels ?? hotels.length}
            </p>
          </div>
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <p className="text-xs text-[#6B6A66]">{tAdmin.kpis.offers}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111113]">
              {stats.publishedOffers ?? offers.length}
            </p>
          </div>
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <p className="text-xs text-[#6B6A66]">{tAdmin.kpis.news}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111113]">
              {stats.newsCount ?? newsItems.length}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-black/10 pb-3">
        {(
          [
            ['tours', `${tAdmin.tabs.tours} (${stats?.totalTours ?? 364})`],
            ['pricing', tAdmin.tabs.pricing],
            ['hotels', `${tAdmin.tabs.hotels} (${hotels.length})`],
            ['offers', `${tAdmin.tabs.offers} (${offers.length})`],
            ['news', `${tAdmin.tabs.news} (${newsItems.length})`],
            ['bookings', `${tAdmin.tabs.bookings} (${bookings.length})`],
            ['destinations', `${tAdmin.tabs.destinations} (${destinations.length})`],
            ['reviews', `${tAdmin.tabs.reviews} (${reviews.length})`],
            ['media', `${tAdmin.tabs.media} (${mediaItems.length})`],
            ['site', tAdmin.tabs.site],
          ] as Array<[AdminTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={activeTab === key}
            onClick={() => setActiveTab(key)}
            className={`min-h-[42px] shrink-0 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap ${
              activeTab === key
                ? 'bg-[#0A0A0B] text-white'
                : 'bg-white text-[#55555D] border border-black/10 hover:text-[#111113]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* SHARED SEARCH & FILTER BAR FOR TOURS & PRICING */}
      {(activeTab === 'tours' || activeTab === 'pricing') && (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B6A66]" />
              <input
                type="search"
                aria-label="Qidirish"
                value={tourQuery}
                onChange={(e) => {
                  setTourQuery(e.target.value);
                  setTourPage(1);
                }}
                placeholder="ID, mamlakat, shahar yoki mehmonxona..."
                className="min-h-[42px] w-full rounded-lg border border-black/15 bg-white py-2 pl-9 pr-3 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:flex">
              <select
                aria-label="Tasdiqlash holati"
                value={tourVerifFilter}
                onChange={(e) => {
                  setTourVerifFilter(e.target.value as '' | 'verified' | 'unverified');
                  setTourPage(1);
                }}
                className="min-h-[42px] rounded-lg border border-black/15 bg-white px-3 py-2 text-xs"
              >
                <option value="">Barcha holatlar</option>
                <option value="verified">Tasdiqlangan</option>
                <option value="unverified">Tasdiqlanmagan</option>
              </select>

              <select
                aria-label="Mavjudlik holati"
                value={tourAvailFilter}
                onChange={(e) => {
                  setTourAvailFilter(e.target.value as '' | 'available' | 'unavailable');
                  setTourPage(1);
                }}
                className="min-h-[42px] rounded-lg border border-black/15 bg-white px-3 py-2 text-xs"
              >
                <option value="">Mavjudlik: Barchasi</option>
                <option value="available">Faqat faol</option>
                <option value="unavailable">Mavjud emas</option>
              </select>
            </div>
          </div>

          {activeTab === 'tours' && (
            <button
              type="button"
              onClick={() => {
                setIsNewTour(true);
                setEditingTour({
                  ...EMPTY_TOUR,
                  id: `IMP-${String((stats?.totalTours ?? 364) + 1).padStart(3, '0')}`,
                });
                setTourFormError('');
                setTourSaveSuccess('');
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-4 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-[#DFC389] sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              <span>Yangi tur qo‘shish</span>
            </button>
          )}
        </div>
      )}

      {/* TAB 1: FULL TOUR & GALLERY MANAGEMENT */}
      {activeTab === 'tours' && (
        <section className="mt-5">
          {tourListError && (
            <div
              role="alert"
              data-testid="admin-tour-list-error"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900"
            >
              {tourListError}
            </div>
          )}
          {tourSaveSuccess && (
            <div
              role="status"
              className="mb-5 flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="font-semibold">{tourSaveSuccess}</span>
              {editingTour?.id && (
                <a
                  href={`/tours/${editingTour.slug || editingTour.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/tours/${editingTour.slug || editingTour.id}`);
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-950 underline"
                >
                  <span>Saytda ko‘rish</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Full Tour Editor Panel */}
          {editingTour && (
            <form
              onSubmit={handleSaveTour}
              className="mb-6 rounded-xl border border-[#C8A45D] bg-white p-4 sm:p-6 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#111113]">
                    {isNewTour ? 'Yangi tur qo‘shish' : `Tahrirlash: ${editingTour.id}`}
                  </h2>
                  {!isNewTour && editingTour.slug && (
                    <a
                      href={`/tours/${editingTour.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/tours/${editingTour.slug}`);
                      }}
                      className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#9D7B38] hover:underline"
                    >
                      <span>Ommaviy sahifani ochish</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTour(null)}
                  className="min-h-[38px] rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold text-[#55555D] hover:text-[#111113]"
                >
                  Bekor qilish
                </button>
              </div>

              {/* Section A: Hotel & Destination Details */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9D7B38]">
                  1. Mehmonxona va Yo‘nalish Ma’lumotlari
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="edit-tour-id" className="block text-xs font-medium">
                      Tour ID
                    </label>
                    <input
                      id="edit-tour-id"
                      type="text"
                      required
                      disabled={!isNewTour}
                      value={editingTour.id || ''}
                      onChange={(e) => setEditingTour({ ...editingTour, id: e.target.value })}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono disabled:bg-zinc-50"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-country" className="block text-xs font-medium">
                      Mamlakat
                    </label>
                    <input
                      id="edit-country"
                      type="text"
                      required
                      value={editingTour.country || ''}
                      onChange={(e) => setEditingTour({ ...editingTour, country: e.target.value })}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-destination" className="block text-xs font-medium">
                      Yo‘nalish (Shahar / Kurort)
                    </label>
                    <input
                      id="edit-destination"
                      type="text"
                      required
                      value={editingTour.destination || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, destination: e.target.value })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-hotel-name" className="block text-xs font-medium">
                      Aniq Mehmonxona Nomi
                    </label>
                    <input
                      id="edit-hotel-name"
                      type="text"
                      required
                      value={editingTour.hotelName || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, hotelName: e.target.value })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="edit-tour-title" className="block text-xs font-medium">
                      Tur sarlavhasi (Tour Title · ixtiyoriy)
                    </label>
                    <input
                      id="edit-tour-title"
                      type="text"
                      value={editingTour.title || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, title: e.target.value })
                      }
                      placeholder="Masalan: Dubay VIP Dam olish — 7 kecha"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="edit-stars" className="block text-xs font-medium">
                      Mehmonxona yulduzi (1–5)
                    </label>
                    <input
                      id="edit-stars"
                      type="number"
                      min={1}
                      max={5}
                      value={editingTour.hotelStars ?? 5}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, hotelStars: Number(e.target.value) })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-website" className="block text-xs font-medium">
                      Rasmiy mehmonxona sayti
                    </label>
                    <input
                      id="edit-website"
                      type="url"
                      value={editingTour.officialWebsite || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, officialWebsite: e.target.value })
                      }
                      placeholder="https://..."
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-location" className="block text-xs font-medium">
                      Mehmonxona joylashuvi
                    </label>
                    <input
                      id="edit-location"
                      type="text"
                      value={editingTour.hotelLocation || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, hotelLocation: e.target.value })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="edit-lat" className="block text-xs font-medium">
                        Kenglik (Lat)
                      </label>
                      <input
                        id="edit-lat"
                        type="number"
                        step="any"
                        value={editingTour.latitude ?? 0}
                        onChange={(e) =>
                          setEditingTour({ ...editingTour, latitude: Number(e.target.value) })
                        }
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-lng" className="block text-xs font-medium">
                        Uzunlik (Lng)
                      </label>
                      <input
                        id="edit-lng"
                        type="number"
                        step="any"
                        value={editingTour.longitude ?? 0}
                        onChange={(e) =>
                          setEditingTour({ ...editingTour, longitude: Number(e.target.value) })
                        }
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section B: Dates, Nights, Meal, Flight & Transfer */}
              <div className="border-t border-black/10 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9D7B38]">
                  2. Sanalar, Davomiylik, Parvoz va Transfer
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="edit-nights" className="block text-xs font-medium">
                      Kecha soni (Nights)
                    </label>
                    <input
                      id="edit-nights"
                      type="number"
                      min={1}
                      max={60}
                      value={editingTour.durationNights ?? 7}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, durationNights: Number(e.target.value) })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-meal" className="block text-xs font-medium">
                      Ovqatlanish (Meal plan)
                    </label>
                    <select
                      id="edit-meal"
                      value={editingTour.mealPlan || 'BB'}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, mealPlan: e.target.value as MealPlan })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    >
                      {['RO', 'BB', 'HB', 'FB', 'AI', 'UAI'].map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-dep-date" className="block text-xs font-medium">
                      Jo‘nash sanasi
                    </label>
                    <input
                      id="edit-dep-date"
                      type="date"
                      value={editingTour.departureDate || ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          departureDate: e.target.value || null,
                        })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-ret-date" className="block text-xs font-medium">
                      Qaytish sanasi (Return date)
                    </label>
                    <input
                      id="edit-ret-date"
                      type="date"
                      value={editingTour.returnDate || ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          returnDate: e.target.value || null,
                        })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-dep-city" className="block text-xs font-medium">
                      Jo‘nash shahri
                    </label>
                    <input
                      id="edit-dep-city"
                      type="text"
                      value={editingTour.departureCity || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, departureCity: e.target.value })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-flight" className="block text-xs font-medium">
                      Parvoz ma’lumoti
                    </label>
                    <input
                      id="edit-flight"
                      type="text"
                      value={editingTour.flightInfo || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, flightInfo: e.target.value || null })
                      }
                      placeholder="Uzbekistan Airways HY-333 (TAS-DXB)"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-transfer" className="block text-xs font-medium">
                      Transfer ma’lumoti
                    </label>
                    <input
                      id="edit-transfer"
                      type="text"
                      value={editingTour.transferInfo || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, transferInfo: e.target.value || null })
                      }
                      placeholder="Individual VIP Mercedes V-Class (DXB - Hotel)"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-insurance" className="block text-xs font-medium">
                      Sug‘urta ma’lumoti (Insurance)
                    </label>
                    <input
                      id="edit-insurance"
                      type="text"
                      value={editingTour.insuranceInfo || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, insuranceInfo: e.target.value || null })
                      }
                      placeholder="Tibbiy sug'urta kiritilgan / alohida"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-avail-dates" className="block text-xs font-medium">
                      Qo‘shimcha sanalar (YYYY-MM-DD, vergul)
                    </label>
                    <input
                      id="edit-avail-dates"
                      type="text"
                      value={(editingTour.availableDates || []).join(', ')}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          availableDates: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="2026-12-20, 2026-12-27"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-avail-places" className="block text-xs font-medium">
                      Bo‘sh joylar soni (ixtiyoriy)
                    </label>
                    <input
                      id="edit-avail-places"
                      type="number"
                      min={0}
                      max={500}
                      value={editingTour.availablePlaces ?? ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          availablePlaces: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="Bo'sh = ko'rsatilmaydi"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section C: Verified Pricing & Supplier Control */}
              <div className="border-t border-black/10 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9D7B38]">
                  3. Tasdiqlangan Narxlar va Hamkor (Supplier) Nazorati
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="edit-verification" className="block text-xs font-medium">
                      Tasdiqlash holati
                    </label>
                    <select
                      id="edit-verification"
                      value={editingTour.verificationStatus || 'unverified'}
                      onChange={(e) => {
                        const nextStatus = e.target.value as 'verified' | 'unverified';
                        setEditingTour({
                          ...editingTour,
                          verificationStatus: nextStatus,
                          lastVerifiedAt:
                            nextStatus === 'verified'
                              ? editingTour.lastVerifiedAt || getTodayIso()
                              : editingTour.lastVerifiedAt,
                        });
                      }}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    >
                      <option value="unverified">Tasdiqlanmagan (Narx so‘rov asosida)</option>
                      <option value="verified">Tasdiqlangan (Verified)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-price" className="block text-xs font-medium">
                      Asosiy paket narxi
                    </label>
                    <input
                      id="edit-price"
                      type="number"
                      min={0}
                      value={editingTour.price ?? ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          price: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="Bo'sh = Narx so'rov asosida"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-price-person" className="block text-xs font-medium">
                      1 kishi uchun narx
                    </label>
                    <input
                      id="edit-price-person"
                      type="number"
                      min={0}
                      value={editingTour.pricePerPerson ?? ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          pricePerPerson: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="1 sayohatchi"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-price-two" className="block text-xs font-medium">
                      2 kishi uchun narx
                    </label>
                    <input
                      id="edit-price-two"
                      type="number"
                      min={0}
                      value={editingTour.priceForTwo ?? ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          priceForTwo: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="2 sayohatchi"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="edit-currency" className="block text-xs font-medium">
                      Valyuta
                    </label>
                    <select
                      id="edit-currency"
                      value={editingTour.currency || 'USD'}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          currency: e.target.value as 'USD' | 'EUR' | 'UZS',
                        })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="UZS">UZS</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="edit-price-valid" className="block text-xs font-medium">
                      Narx amal qilish muddati
                    </label>
                    <input
                      id="edit-price-valid"
                      type="date"
                      value={editingTour.priceValidUntil || ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          priceValidUntil: e.target.value || null,
                        })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-last-verified" className="block text-xs font-medium">
                      Oxirgi tekshiruv sanasi
                    </label>
                    <input
                      id="edit-last-verified"
                      type="date"
                      value={editingTour.lastVerifiedAt || ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          lastVerifiedAt: e.target.value || null,
                        })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-supplier" className="block text-xs font-medium">
                      Hamkor / Supplier ma’lumoti
                    </label>
                    <input
                      id="edit-supplier"
                      type="text"
                      value={editingTour.supplierInfo || ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          supplierInfo: e.target.value || null,
                        })
                      }
                      placeholder="Rasmiy shartnoma / Turoperator nomi"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-price-usd" className="block text-xs font-medium">
                      Qo‘shimcha narx (USD ekv.)
                    </label>
                    <input
                      id="edit-price-usd"
                      type="number"
                      min={0}
                      value={editingTour.priceUsd ?? ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          priceUsd: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="Masalan: 1250"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-price-uzs" className="block text-xs font-medium">
                      Qo‘shimcha narx (UZS ekv.)
                    </label>
                    <input
                      id="edit-price-uzs"
                      type="number"
                      min={0}
                      value={editingTour.priceUzs ?? ''}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          priceUzs: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      placeholder="Masalan: 15900000"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-pub-status" className="block text-xs font-medium">
                      Nashr holati (Status)
                    </label>
                    <select
                      id="edit-pub-status"
                      value={editingTour.publicationStatus || 'published'}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          publicationStatus: e.target.value as PublicationStatus,
                        })
                      }
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    >
                      <option value="published">Nashr qilingan (Published)</option>
                      <option value="draft">Qoralama (Draft)</option>
                    </select>
                  </div>
                </div>
                {editingTour.verificationStatus !== 'verified' &&
                  (editingTour.price !== null ||
                    editingTour.pricePerPerson !== null ||
                    editingTour.priceForTwo !== null) && (
                    <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                      Eslatma: Saytda narx ko‘rinishi uchun «Tasdiqlash holati»ni «Tasdiqlangan (Verified)» ga o‘zgartiring. Tasdiqlanmagan paketlarda sayt «Narx so&apos;rov asosida» ko‘rsatadi.
                    </p>
                  )}
              </div>

              {/* Section D: Professional Hotel Photo Gallery Manager */}
              <div className="rounded-xl border border-black/10 bg-[#FAF9F6] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#111113]">
                      4. Mehmonxona Surat Galereyasi ({editingTour.hotelGallery?.length || 0})
                    </p>
                    <p className="text-[11px] text-[#6B6A66]">
                      Telefon yoki kompyuterdan bir nechta surat tanlang, asosiy suratni belgilang, tartiblang va tavsif yozing. Saqlashdan oldin preview ko‘rinadi.
                    </p>
                  </div>
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0A0A0B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B]">
                    <ImagePlus className="h-4 w-4" />
                    <span>{preparingPhotos ? 'Tayyorlanmoqda...' : 'Suratlarni yuklash (Ko‘p tanlash)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleMultiPhotoSelect}
                      className="hidden"
                    />
                  </label>
                </div>

                {editingTour.hotelGallery && editingTour.hotelGallery.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {editingTour.hotelGallery.map((item, idx) => (
                      <div
                        key={`${idx}-${item.url.slice(0, 32)}`}
                        className={`flex flex-col overflow-hidden rounded-lg border bg-white ${
                          idx === 0 || item.isMain ? 'border-[#C8A45D] ring-1 ring-[#C8A45D]' : 'border-black/15'
                        }`}
                      >
                        <div className="relative aspect-[16/10] w-full bg-[#141417]">
                          <img
                            src={item.pendingDataUrl || item.url}
                            alt={item.description || `Hotel gallery ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
                            {(idx === 0 || item.isMain) && (
                              <span className="rounded bg-[#C8A45D] px-2 py-0.5 text-[10px] font-semibold text-[#0A0A0B]">
                                Asosiy surat
                              </span>
                            )}
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                item.pendingDataUrl
                                  ? 'bg-amber-900/85 text-amber-100'
                                  : 'bg-black/75 text-white'
                              }`}
                            >
                              {item.pendingDataUrl ? 'Preview · Saqlanmagan' : 'Saqlangan'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col gap-2.5 p-3">
                          <input
                            id={`edit-photo-desc-${idx}`}
                            type="text"
                            aria-label={`Surat tavsifi ${idx + 1}`}
                            value={item.description}
                            onChange={(e) => handlePhotoDescriptionChange(idx, e.target.value)}
                            placeholder="Surat tavsifi (masalan: Plyaj va asosiy bino)"
                            className="min-h-[38px] w-full rounded-md border border-black/15 px-2.5 py-1.5 text-xs"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMovePhoto(idx, -1)}
                                aria-label="Oldinga surish"
                                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded border border-black/15 text-xs disabled:opacity-35 hover:bg-zinc-100"
                              >
                                <ArrowLeft className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === (editingTour.hotelGallery?.length || 1) - 1}
                                onClick={() => handleMovePhoto(idx, 1)}
                                aria-label="Keyinga surish"
                                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded border border-black/15 text-xs disabled:opacity-35 hover:bg-zinc-100"
                              >
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                              {idx !== 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleSetMainPhoto(idx)}
                                  className="min-h-[36px] inline-flex items-center gap-1 rounded border border-[#C8A45D] px-2 text-[11px] font-semibold text-[#9D7B38] hover:bg-[#C8A45D]/15"
                                >
                                  <Star className="h-3 w-3" />
                                  <span>Asosiy</span>
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <label className="min-h-[36px] inline-flex cursor-pointer items-center gap-1 rounded border border-black/15 px-2 text-[11px] font-semibold hover:bg-zinc-100">
                                <RefreshCw className="h-3 w-3" />
                                <span>Almashtirish</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleReplacePhoto(idx, e)}
                                  className="hidden"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(idx)}
                                aria-label={`Suratni o'chirish ${idx + 1}`}
                                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded border border-red-200 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section E: Trilingual Descriptions & Services */}
              <div className="border-t border-black/10 pt-5 space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9D7B38]">
                  5. Tavsiflar (UZ / RU / EN) va Xizmatlar
                </h3>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div>
                    <label htmlFor="edit-desc-uz" className="block text-xs font-medium">
                      Tavsif (O‘zbekcha)
                    </label>
                    <textarea
                      id="edit-desc-uz"
                      rows={3}
                      value={editingTour.descriptionUz || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, descriptionUz: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-desc-ru" className="block text-xs font-medium">
                      Описание (Русский)
                    </label>
                    <textarea
                      id="edit-desc-ru"
                      rows={3}
                      value={editingTour.descriptionRu || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, descriptionRu: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-desc-en" className="block text-xs font-medium">
                      Description (English)
                    </label>
                    <textarea
                      id="edit-desc-en"
                      rows={3}
                      value={editingTour.descriptionEn || ''}
                      onChange={(e) =>
                        setEditingTour({ ...editingTour, descriptionEn: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="edit-facilities" className="block text-xs font-medium">
                      Mehmonxona qulayliklari (har bir qator)
                    </label>
                    <textarea
                      id="edit-facilities"
                      rows={3}
                      value={(editingTour.facilities || []).join('\n')}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          facilities: e.target.value.split('\n'),
                        })
                      }
                      placeholder="Xususiy plyaj&#10;Ochiq basseyn&#10;SPA markazi"
                      className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium">Kiritilgan xizmatlar (har bir qator)</label>
                    <textarea
                      rows={3}
                      value={(editingTour.includedServices || []).join('\n')}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          includedServices: e.target.value.split('\n'),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium">Kiritilmagan xizmatlar (har bir qator)</label>
                    <textarea
                      rows={3}
                      value={(editingTour.excludedServices || []).join('\n')}
                      onChange={(e) =>
                        setEditingTour({
                          ...editingTour,
                          excludedServices: e.target.value.split('\n'),
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 border-t border-black/10 pt-4 text-xs">
                <label className="inline-flex min-h-[36px] items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingTour.isAvailable !== false}
                    onChange={(e) =>
                      setEditingTour({ ...editingTour, isAvailable: e.target.checked })
                    }
                  />
                  <span>Katalogda faol (Available)</span>
                </label>
                <label className="inline-flex min-h-[36px] items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editingTour.isFeatured)}
                    onChange={(e) =>
                      setEditingTour({ ...editingTour, isFeatured: e.target.checked })
                    }
                  />
                  <span>Tanlangan tur (Featured)</span>
                </label>
                <label className="inline-flex min-h-[36px] items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editingTour.isSpecialOffer)}
                    onChange={(e) =>
                      setEditingTour({ ...editingTour, isSpecialOffer: e.target.checked })
                    }
                  />
                  <span>Maxsus taklif (Special Offer)</span>
                </label>
              </div>

              {tourFormError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {tourFormError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setEditingTour(null)}
                  className="min-h-[44px] rounded-lg border border-black/15 bg-white px-5 py-2.5 text-xs font-semibold text-[#111113]"
                >
                  Yopish
                </button>
                <button
                  type="submit"
                  disabled={savingTour || preparingPhotos}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0A0A0B] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{savingTour ? 'Saqlanmoqda...' : 'Saqlash'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Mobile Tour Cards (Samsung Android) */}
          <div className="space-y-3 md:hidden">
            {toursResp?.items.map((tour) => (
              <div key={tour.id} className="rounded-xl border border-black/10 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[#9D7B38]">{tour.id}</span>
                    <h3 className="mt-0.5 text-sm font-semibold text-[#111113]">{tour.hotelName}</h3>
                    <p className="text-xs text-[#6B6A66]">
                      {tour.destination}, {tour.country} · {'★'.repeat(tour.hotelStars)} · {tour.durationNights} kecha
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(tour)}
                    className={`min-h-[34px] shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                      tour.isAvailable ? 'bg-emerald-50 text-emerald-800' : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {tour.isAvailable ? 'Faol' : 'Yopiq'}
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-black/8 pt-3 text-xs">
                  <div>
                    <p className="font-mono font-semibold text-[#111113]">
                      {formatPriceLabel(tour, 'uz')}
                    </p>
                    <p className="text-[11px] text-[#6B6A66]">
                      {tour.hotelPhotos.length} surat · {tour.verificationStatus === 'verified' ? 'Tasdiqlangan' : 'Tasdiqlanmagan'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditorForTour(tour)}
                      className="min-h-[40px] rounded-lg bg-[#0A0A0B] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      Tahrirlash
                    </button>
                    {confirmDeleteTourId === tour.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDeleteTour(tour.id)}
                          className="min-h-[40px] rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white"
                        >
                          Tasdiqlash
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTourId(null)}
                          className="min-h-[40px] rounded-lg border border-black/15 px-3 py-2 text-xs font-semibold"
                        >
                          Bekor
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setTourListError('');
                          setConfirmDeleteTourId(tour.id);
                        }}
                        aria-label={`Delete ${tour.id}`}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Tours Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-black/10 bg-white md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black/10 bg-[#FAF9F6] text-[#55555D]">
                <tr>
                  <th className="px-4 py-3 font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Mehmonxona</th>
                  <th className="px-4 py-3 font-semibold">Yo‘nalish</th>
                  <th className="px-4 py-3 font-semibold">Narx / Suratlar</th>
                  <th className="px-4 py-3 font-semibold">Mavjudlik</th>
                  <th className="px-4 py-3 text-right font-semibold">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8">
                {toursResp?.items.map((tour) => (
                  <tr key={tour.id} className="hover:bg-[#FAF9F6]/60">
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums">{tour.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#111113]">{tour.hotelName}</p>
                      <p className="text-[11px] text-[#6B6A66]">
                        {'★'.repeat(tour.hotelStars)} · {tour.mealPlan} · {tour.durationNights} kecha
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#3A3A40]">
                      {tour.destination}, {tour.country}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      <p className="font-semibold text-[#111113]">
                        {formatPriceLabel(tour, 'uz')}
                      </p>
                      <p className="text-[11px] font-sans text-[#6B6A66]">
                        {tour.hotelPhotos.length} surat · {tour.verificationStatus === 'verified' ? 'Verified' : 'Unverified'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(tour)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                          tour.isAvailable
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {tour.isAvailable ? 'Faol' : 'O‘chirilgan'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditorForTour(tour)}
                          className="rounded-md border border-black/15 px-3 py-1.5 text-[11px] font-semibold hover:bg-black hover:text-white"
                        >
                          Tahrirlash
                        </button>
                        {confirmDeleteTourId === tour.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteTour(tour.id)}
                              className="rounded-md bg-red-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-800"
                            >
                              Tasdiqlash
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTourId(null)}
                              className="rounded-md border border-black/15 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-zinc-100"
                            >
                              Bekor
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setTourListError('');
                              setConfirmDeleteTourId(tour.id);
                            }}
                            aria-label={`Delete ${tour.id}`}
                            className="rounded-md border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {toursResp && toursResp.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-[#55555D]">
              <span className="font-mono tabular-nums">
                Sahifa {toursResp.page} / {toursResp.totalPages} (Jami: {toursResp.total})
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={tourPage <= 1}
                  onClick={() => setTourPage((p) => p - 1)}
                  className="min-h-[38px] rounded-lg border border-black/15 bg-white px-3 py-1.5 disabled:opacity-40"
                >
                  Oldingi
                </button>
                <button
                  type="button"
                  disabled={tourPage >= toursResp.totalPages}
                  onClick={() => setTourPage((p) => p + 1)}
                  className="min-h-[38px] rounded-lg border border-black/15 bg-white px-3 py-1.5 disabled:opacity-40"
                >
                  Keyingi
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: QUICK PRICE & VERIFICATION MANAGEMENT */}
      {activeTab === 'pricing' && (
        <section className="mt-5 space-y-4">
          <div className="rounded-xl border border-black/10 bg-[#FAF9F6] p-4 text-xs text-[#55555D]">
            Haqiqiy paket narxlari, 1 kishi va 2 kishi uchun tariflar, amal qilish muddati hamda hamkor (supplier) ma’lumotlarini tezkor yangilang. Tasdiqlanmagan narxlar avtomatik tarzda «Narx so&apos;rov asosida» ko‘rinishida qoladi.
          </div>

          <div className="space-y-3">
            {toursResp?.items.map((tour) => {
              const draft = priceEdits[tour.id];
              if (!draft) return null;
              return (
                <div key={tour.id} className="rounded-xl border border-black/10 bg-white p-4">
                  <div className="flex flex-col gap-2 border-b border-black/8 pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#9D7B38]">{tour.id}</span>
                      <h3 className="text-sm font-semibold text-[#111113]">
                        {tour.hotelName} · {tour.destination} ({tour.country})
                      </h3>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#111113]">
                      Saytda: {formatPriceLabel(tour, 'uz')}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="block text-[11px] font-medium text-[#55555D]">Holat</label>
                      <select
                        value={draft.verificationStatus}
                        onChange={(e) =>
                          setPriceEdits((prev) => ({
                            ...prev,
                            [tour.id]: {
                              ...draft,
                              verificationStatus: e.target.value as 'verified' | 'unverified',
                              lastVerifiedAt:
                                e.target.value === 'verified'
                                  ? draft.lastVerifiedAt || getTodayIso()
                                  : draft.lastVerifiedAt,
                            },
                          }))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-2.5 py-1.5 text-xs"
                      >
                        <option value="unverified">Tasdiqlanmagan</option>
                        <option value="verified">Tasdiqlangan (Verified)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#55555D]">Paket narxi</label>
                      <input
                        type="number"
                        min={0}
                        value={draft.price}
                        onChange={(e) =>
                          setPriceEdits((prev) => ({
                            ...prev,
                            [tour.id]: { ...draft, price: e.target.value },
                          }))
                        }
                        placeholder="Narx"
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#55555D]">1 kishi / 2 kishi</label>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        <input
                          type="number"
                          min={0}
                          value={draft.pricePerPerson}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({
                              ...prev,
                              [tour.id]: { ...draft, pricePerPerson: e.target.value },
                            }))
                          }
                          placeholder="1 kishi"
                          className="min-h-[40px] w-full rounded-lg border border-black/15 px-2 py-1.5 text-xs font-mono"
                        />
                        <input
                          type="number"
                          min={0}
                          value={draft.priceForTwo}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({
                              ...prev,
                              [tour.id]: { ...draft, priceForTwo: e.target.value },
                            }))
                          }
                          placeholder="2 kishi"
                          className="min-h-[40px] w-full rounded-lg border border-black/15 px-2 py-1.5 text-xs font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#55555D]">Valyuta va muddat</label>
                      <div className="mt-1 grid grid-cols-3 gap-1.5">
                        <select
                          value={draft.currency}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({
                              ...prev,
                              [tour.id]: {
                                ...draft,
                                currency: e.target.value as 'USD' | 'EUR' | 'UZS',
                              },
                            }))
                          }
                          className="min-h-[40px] rounded-lg border border-black/15 px-2 py-1.5 text-xs"
                        >
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="UZS">UZS</option>
                        </select>
                        <input
                          type="date"
                          value={draft.priceValidUntil}
                          onChange={(e) =>
                            setPriceEdits((prev) => ({
                              ...prev,
                              [tour.id]: { ...draft, priceValidUntil: e.target.value },
                            }))
                          }
                          className="col-span-2 min-h-[40px] rounded-lg border border-black/15 px-2 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <input
                      type="text"
                      value={draft.supplierInfo}
                      onChange={(e) =>
                        setPriceEdits((prev) => ({
                          ...prev,
                          [tour.id]: { ...draft, supplierInfo: e.target.value },
                        }))
                      }
                      placeholder="Hamkor / Supplier ma'lumoti (masalan: Hotel Direct Allotment)"
                      className="min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-1.5 text-xs sm:max-w-md"
                    />
                    <button
                      type="button"
                      disabled={quickSavingId === tour.id}
                      onClick={() => handleQuickPriceSave(tour)}
                      className="min-h-[40px] rounded-lg bg-[#0A0A0B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
                    >
                      {quickSavingId === tour.id ? 'Saqlanmoqda...' : 'Narxni saqlash'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: BOOKINGS WITH SEARCH, FILTER & CSV EXPORT */}
      {activeTab === 'bookings' && (
        <section className="mt-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B6A66]" />
                <input
                  type="search"
                  aria-label="Bronlarni qidirish"
                  value={bookingQuery}
                  onChange={(e) => setBookingQuery(e.target.value)}
                  placeholder="Kod, mijoz, telefon, mamlakat..."
                  className="min-h-[42px] w-full rounded-lg border border-black/15 bg-white py-2 pl-9 pr-3 text-xs"
                />
              </div>
              <select
                aria-label="Bron holati filtri"
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value as BookingStatus | '')}
                className="min-h-[42px] rounded-lg border border-black/15 bg-white px-3 py-2 text-xs"
              >
                <option value="">Barcha holatlar</option>
                <option value="new">Yangi (new)</option>
                <option value="contacted">Bog‘lanildi (contacted)</option>
                <option value="confirmed">Tasdiqlandi (confirmed)</option>
                <option value="cancelled">Bekor qilindi (cancelled)</option>
              </select>
            </div>

            <button
              type="button"
              disabled={exportingCsv}
              onClick={handleExportBookingsCsv}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0A0A0B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exportingCsv ? 'Yuklanmoqda...' : 'CSV eksport'}</span>
            </button>
          </div>

          {bookings.length === 0 ? (
            <div className="rounded-xl border border-black/10 bg-white p-8 text-center text-xs text-[#6B6A66]">
              Bron so‘rovlari topilmadi.
            </div>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {bookings.map((b) => (
                  <div key={b.id} className="rounded-xl border border-black/10 bg-white p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold">{b.bookingCode}</span>
                      <select
                        value={b.status}
                        onChange={(e) =>
                          handleBookingStatusChange(b.id, e.target.value as BookingStatus)
                        }
                        className="min-h-[36px] rounded-md border border-black/15 bg-white px-2.5 py-1 text-xs"
                      >
                        <option value="new">Yangi (new)</option>
                        <option value="contacted">Bog‘lanildi</option>
                        <option value="confirmed">Tasdiqlandi</option>
                        <option value="cancelled">Bekor qilindi</option>
                      </select>
                    </div>
                    <p className="font-semibold text-[#111113]">
                      {b.customerName} · {b.phoneNumber}
                    </p>
                    {b.customerEmail && <p className="text-[#55555D]">{b.customerEmail}</p>}
                    <p className="text-[#55555D]">{b.tourTitleSnapshot}</p>
                    <p className="font-mono text-[#6B6A66]">
                      {b.departureDate} · {b.adultsCount} kattalar, {b.childrenCount} bolalar
                    </p>
                    {b.message && <p className="text-[#6B6A66]">{b.message}</p>}
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-xl border border-black/10 bg-white md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-black/10 bg-[#FAF9F6] text-[#55555D]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Kod</th>
                      <th className="px-4 py-3 font-semibold">Mijoz</th>
                      <th className="px-4 py-3 font-semibold">Mamlakat / Tanlangan Tur</th>
                      <th className="px-4 py-3 font-semibold">Sana / Kattalar & Bolalar</th>
                      <th className="px-4 py-3 font-semibold">Holat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/8">
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="px-4 py-3 font-mono font-semibold">{b.bookingCode}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#111113]">{b.customerName}</p>
                          <p className="text-[#55555D]">{b.phoneNumber}</p>
                          {b.customerEmail && <p className="text-[11px] text-[#6B6A66]">{b.customerEmail}</p>}
                          {b.message && <p className="mt-1 text-[11px] text-[#6B6A66]">{b.message}</p>}
                        </td>
                        <td className="px-4 py-3">
                          {b.countrySnapshot && (
                            <p className="font-semibold text-[#9D7B38]">{b.countrySnapshot}</p>
                          )}
                          <p>{b.tourTitleSnapshot}</p>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          <p>{b.departureDate}</p>
                          <p className="text-[11px] text-[#6B6A66]">
                            {b.adultsCount} kattalar · {b.childrenCount} bolalar ({b.travelersCount})
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={b.status}
                            onChange={(e) =>
                              handleBookingStatusChange(b.id, e.target.value as BookingStatus)
                            }
                            className="rounded-md border border-black/15 bg-white px-2.5 py-1 text-xs"
                          >
                            <option value="new">Yangi (new)</option>
                            <option value="contacted">Bog‘lanildi</option>
                            <option value="confirmed">Tasdiqlandi</option>
                            <option value="cancelled">Bekor qilindi</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 4: DESTINATIONS ADD, EDIT & COVER UPLOAD */}
      {activeTab === 'destinations' && (
        <section className="mt-5 space-y-6">
          <form
            onSubmit={handleSaveDestination}
            className="space-y-4 rounded-xl border border-black/10 bg-white p-4 sm:p-5"
          >
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <h2 className="font-display text-lg font-semibold text-[#111113]">
                {destIsNew ? 'Yangi yo‘nalish qo‘shish' : `Yo‘nalishni tahrirlash: ${destCity}, ${destCountry}`}
              </h2>
              {!destIsNew && (
                <button
                  type="button"
                  onClick={resetDestForm}
                  className="text-xs font-semibold text-[#6B6A66] hover:text-[#111113]"
                >
                  Bekor qilish
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <input
                type="text"
                required
                disabled={!destIsNew}
                placeholder="slug id (masalan: bali)"
                value={destId}
                onChange={(e) => setDestId(e.target.value)}
                className="min-h-[42px] rounded-lg border border-black/15 px-3 py-2 text-xs disabled:bg-zinc-100"
              />
              <input
                type="text"
                required
                placeholder="Mamlakat"
                value={destCountry}
                onChange={(e) => setDestCountry(e.target.value)}
                className="min-h-[42px] rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Shahar"
                value={destCity}
                onChange={(e) => setDestCity(e.target.value)}
                className="min-h-[42px] rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Mintaqa"
                value={destRegion}
                onChange={(e) => setDestRegion(e.target.value)}
                className="min-h-[42px] rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Kategoriya"
                value={destCategory}
                onChange={(e) => setDestCategory(e.target.value)}
                className="min-h-[42px] rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Tavsif (UZ)"
                value={destDescUz}
                onChange={(e) => setDestDescUz(e.target.value)}
                className="min-h-[40px] rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Описание (RU)"
                value={destDescRu}
                onChange={(e) => setDestDescRu(e.target.value)}
                className="min-h-[40px] rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Description (EN)"
                value={destDescEn}
                onChange={(e) => setDestDescEn(e.target.value)}
                className="min-h-[40px] rounded-lg border border-black/15 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex flex-col gap-3 border-t border-black/10 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-black/15 bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold hover:border-[#0A0A0B]">
                  <ImagePlus className="h-4 w-4" />
                  <span>Muqova suratini yuklash</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleDestCoverSelect}
                    className="hidden"
                  />
                </label>
                {(destPendingCover || (destCoverUrl && isSafeImageSrc(destCoverUrl))) && (
                  <div className="flex items-center gap-2">
                    <img
                      src={destPendingCover || destCoverUrl}
                      alt="Destination cover preview"
                      className="h-11 w-16 rounded border border-black/15 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setDestPendingCover('');
                        setDestCoverUrl('');
                      }}
                      className="text-xs text-red-700 underline"
                    >
                      O‘chirish
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={destIsPopular}
                    onChange={(e) => setDestIsPopular(e.target.checked)}
                  />
                  <span>Mashhur yo‘nalish</span>
                </label>
                <button
                  type="submit"
                  disabled={savingDest}
                  className="min-h-[42px] rounded-lg bg-[#0A0A0B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
                >
                  {savingDest
                    ? 'Saqlanmoqda...'
                    : destIsNew
                      ? 'Yo‘nalish qo‘shish'
                      : 'O‘zgarishlarni saqlash'}
                </button>
              </div>
            </div>

            {destError && <p className="text-xs text-red-700">{destError}</p>}
          </form>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-white p-4 text-xs"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {d.coverImageUrl && isSafeImageSrc(d.coverImageUrl) && (
                    <img
                      src={d.coverImageUrl}
                      alt={`${d.city}, ${d.country}`}
                      className="h-12 w-16 shrink-0 rounded-md border border-black/10 object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#111113]">
                      {d.city}, {d.country}
                    </p>
                    <p className="truncate text-[#6B6A66]">
                      {d.category} · {d.tourCount ?? 0} tur
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditDestination(d)}
                    aria-label={`Edit destination ${d.city}`}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-md border border-black/15 p-1.5 text-[#111113] hover:bg-zinc-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {confirmDeleteDestId === d.id ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          setDestError('');
                          try {
                            await deleteAdminDestination(token, d.id);
                            setConfirmDeleteDestId(null);
                            await loadDashboardData(token);
                          } catch (err) {
                            setDestError((err as Error).message || 'Yo‘nalishni o‘chirishda xatolik');
                          }
                        }}
                        className="min-h-[38px] rounded-md bg-red-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-800"
                      >
                        Tasdiqlash
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteDestId(null)}
                        className="min-h-[38px] rounded-md border border-black/15 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-zinc-100"
                      >
                        Bekor
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteDestId(d.id)}
                      aria-label={`Delete destination ${d.city}`}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-md border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 5: REVIEWS FULL CRUD */}
      {activeTab === 'reviews' && (
        <section className="mt-5 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#55555D]">
              Faqat kompaniya tomonidan tasdiqlangan real mijoz fikrlarini qo‘shing, tahrirlang yoki boshqaring.
            </p>
            <button
              type="button"
              onClick={openNewReviewForm}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#C8A45D] px-4 py-2 text-xs font-semibold text-[#0A0A0B] hover:bg-[#DFC389]"
            >
              <Plus className="h-4 w-4" />
              <span>Yangi sharh qo‘shish</span>
            </button>
          </div>

          {reviewFormOpen && (
            <form
              onSubmit={handleSaveReview}
              className="rounded-xl border border-[#C8A45D] bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-black/10 pb-3">
                <h3 className="font-display text-lg font-semibold text-[#111113]">
                  {editingReviewId ? 'Sharhni tahrirlash' : 'Haqiqiy mijoz sharhini qo‘shish'}
                </h3>
                <button
                  type="button"
                  onClick={() => setReviewFormOpen(false)}
                  className="text-xs font-semibold text-[#6B6A66] hover:text-[#111113]"
                >
                  Yopish
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="admin-rev-author" className="block text-xs font-medium">
                    Mijoz ismi
                  </label>
                  <input
                    id="admin-rev-author"
                    type="text"
                    required
                    value={revAuthor}
                    onChange={(e) => setRevAuthor(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="admin-rev-dest" className="block text-xs font-medium">
                    Yo‘nalish / Mehmonxona izohi
                  </label>
                  <input
                    id="admin-rev-dest"
                    type="text"
                    value={revDestNote}
                    onChange={(e) => setRevDestNote(e.target.value)}
                    placeholder="Dubai · Atlantis The Palm"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="admin-rev-code" className="block text-xs font-medium">
                    Bron kodi (ixtiyoriy)
                  </label>
                  <input
                    id="admin-rev-code"
                    type="text"
                    value={revBookingCode}
                    onChange={(e) => setRevBookingCode(e.target.value)}
                    placeholder="BK-XXXXXX"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="admin-rev-rating" className="block text-xs font-medium">
                    Baho (1–5)
                  </label>
                  <select
                    id="admin-rev-rating"
                    value={revRating}
                    onChange={(e) => setRevRating(Number(e.target.value))}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} ★
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="admin-rev-comment" className="block text-xs font-medium">
                  Sharh matni
                </label>
                <textarea
                  id="admin-rev-comment"
                  rows={3}
                  required
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-black/15 bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold hover:border-[#0A0A0B]">
                    <ImagePlus className="h-4 w-4" />
                    <span>Mijoz surati (ixtiyoriy)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleReviewPhotoSelect}
                      className="hidden"
                    />
                  </label>
                  {(revPendingDataUrl || (revPhotoUrl && isSafeImageSrc(revPhotoUrl))) && (
                    <div className="flex items-center gap-2">
                      <img
                        src={revPendingDataUrl || revPhotoUrl}
                        alt="Review preview"
                        className="h-12 w-16 rounded border border-black/15 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setRevPhotoUrl('');
                          setRevPendingDataUrl('');
                        }}
                        className="text-xs text-red-700 underline"
                      >
                        O‘chirish
                      </button>
                    </div>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={revApproved}
                    onChange={(e) => setRevApproved(e.target.checked)}
                  />
                  <span>Saytda ko‘rsatish (Tasdiqlash)</span>
                </label>
              </div>

              {revFormError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {revFormError}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={savingReview}
                  className="min-h-[42px] rounded-lg bg-[#0A0A0B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B]"
                >
                  {savingReview ? 'Saqlanmoqda...' : 'Sharhni saqlash'}
                </button>
              </div>
            </form>
          )}

          {revListError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {revListError}
            </div>
          )}

          {reviews.length === 0 ? (
            <div className="rounded-xl border border-black/10 bg-white p-8 text-center text-xs text-[#6B6A66]">
              Hozircha mijozlar sharhlari yo‘q. Yuqoridagi tugma orqali tasdiqlangan mijoz sharhini qo‘shishingiz mumkin.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-black/10 bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    {r.photoUrl && isSafeImageSrc(r.photoUrl) && (
                      <img
                        src={r.photoUrl}
                        alt={r.authorName}
                        className="h-16 w-20 shrink-0 rounded-lg border border-black/10 object-cover"
                      />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6A66]">
                        <span className="font-mono font-semibold text-[#111113]">{r.bookingCode}</span>
                        <span>·</span>
                        <span className="font-semibold text-[#111113]">{r.authorName}</span>
                        <span>·</span>
                        <span>{r.rating}/5 ★</span>
                        {r.destinationNote && (
                          <>
                            <span>·</span>
                            <span className="text-[#9D7B38]">{r.destinationNote}</span>
                          </>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-[#111113]">{r.comment}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditReviewForm(r)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-zinc-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Tahrirlash</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewToggle(r.id, !r.isApproved)}
                      className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                        r.isApproved
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-[#0A0A0B] text-white'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{r.isApproved ? 'Tasdiqlangan' : 'Tasdiqlash'}</span>
                    </button>
                    {confirmDeleteReviewId === r.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(r.id)}
                          className="inline-flex min-h-[38px] items-center rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                        >
                          Tasdiqlash
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteReviewId(null)}
                          className="inline-flex min-h-[38px] items-center rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold hover:bg-zinc-100"
                        >
                          Bekor
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteReviewId(r.id)}
                        aria-label={`Delete review ${r.authorName}`}
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* MODULAR TABS: HOTELS, OFFERS, MEDIA LIBRARY */}
      {activeTab === 'hotels' && token && (
        <AdminHotelsTab
          token={token}
          lang={lang}
          hotels={hotels}
          onRefresh={() => loadDashboardData(token)}
        />
      )}

      {activeTab === 'offers' && token && (
        <AdminOffersTab
          token={token}
          lang={lang}
          offers={offers}
          onRefresh={() => loadDashboardData(token)}
        />
      )}

      {activeTab === 'news' && token && (
        <AdminNewsTab
          token={token}
          lang={lang}
          items={newsItems}
          onChanged={() => loadDashboardData(token)}
        />
      )}

      {activeTab === 'media' && token && (
        <AdminMediaTab
          token={token}
          lang={lang}
          mediaItems={mediaItems}
          onRefresh={() => loadDashboardData(token)}
        />
      )}

      {/* TAB 6: SITE CONTENT CMS, CONTACTS & PASSWORD CHANGE */}
      {activeTab === 'site' && (
        <section className="mt-5 space-y-8">
          <form
            onSubmit={handleSaveSiteSettings}
            className="rounded-xl border border-black/10 bg-white p-5 sm:p-6 space-y-6"
          >
            <div className="border-b border-black/10 pb-3">
              <h2 className="font-display text-xl font-semibold text-[#111113]">
                Sayt Matnlari, Bannerlar va Aloqa Kanallari
              </h2>
              <p className="mt-1 text-xs text-[#6B6A66]">
                Bosh sahifa sarlavhalari, «Biz haqimizda» bo‘limi, maxsus taklif banneri hamda Telegram/Telefon tugmalari shu yerdan boshqariladi.
              </p>
            </div>

            {/* Hero & Special Banner */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9D7B38]">
                1. Bosh sahifa (Hero) va Maxsus taklif banneri
              </h3>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium">Hero sarlavha (UZ)</label>
                  <input
                    type="text"
                    value={siteDraft.heroTitleUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroTitleUz: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Hero sarlavha (RU)</label>
                  <input
                    type="text"
                    value={siteDraft.heroTitleRu}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroTitleRu: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Hero sarlavha (EN)</label>
                  <input
                    type="text"
                    value={siteDraft.heroTitleEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroTitleEn: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Hero tavsif (UZ)</label>
                  <textarea
                    rows={2}
                    value={siteDraft.heroSubtitleUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroSubtitleUz: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Hero tavsif (RU)</label>
                  <textarea
                    rows={2}
                    value={siteDraft.heroSubtitleRu}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroSubtitleRu: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Hero tavsif (EN)</label>
                  <textarea
                    rows={2}
                    value={siteDraft.heroSubtitleEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, heroSubtitleEn: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Maxsus taklif banneri (UZ)</label>
                  <input
                    type="text"
                    value={siteDraft.specialBannerUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, specialBannerUz: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Maxsus taklif banneri (RU)</label>
                  <input
                    type="text"
                    value={siteDraft.specialBannerRu}
                    onChange={(e) => setSiteDraft({ ...siteDraft, specialBannerRu: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Maxsus taklif banneri (EN)</label>
                  <input
                    type="text"
                    value={siteDraft.specialBannerEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, specialBannerEn: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <img
                  src={pendingHeroPhoto || siteDraft.heroImageUrl}
                  alt="Hero preview"
                  className="h-16 w-28 rounded-lg border border-black/15 object-cover"
                />
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-black/15 px-3.5 py-2 text-xs font-semibold hover:border-[#0A0A0B]">
                  <ImagePlus className="h-4 w-4" />
                  <span>Hero fon suratini almashtirish</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleSitePhotoSelect('hero', e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* About Us */}
            <div className="border-t border-black/10 pt-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9D7B38]">
                2. Biz haqimizda (About Us)
              </h3>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium">Sarlavha (UZ)</label>
                  <input
                    type="text"
                    value={siteDraft.aboutTitleUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutTitleUz: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Sarlavha (RU)</label>
                  <input
                    type="text"
                    value={siteDraft.aboutTitleRu}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutTitleRu: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Sarlavha (EN)</label>
                  <input
                    type="text"
                    value={siteDraft.aboutTitleEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutTitleEn: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Kompaniya haqida (UZ)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.aboutBodyUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutBodyUz: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Kompaniya haqida (RU)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.aboutBodyRu}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutBodyRu: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Kompaniya haqida (EN)</label>
                  <textarea
                    rows={3}
                    value={siteDraft.aboutBodyEn}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutBodyEn: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Maqsad (UZ)</label>
                  <textarea
                    rows={2}
                    value={siteDraft.aboutMissionUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutMissionUz: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Xizmat yondashuvi (UZ)</label>
                  <textarea
                    rows={2}
                    value={siteDraft.aboutApproachUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, aboutApproachUz: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={pendingAboutPhoto || siteDraft.aboutImageUrl}
                    alt="About preview"
                    className="h-16 w-24 rounded-lg border border-black/15 object-cover"
                  />
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-black/15 px-3 py-2 text-xs font-semibold hover:border-[#0A0A0B]">
                    <ImagePlus className="h-4 w-4" />
                    <span>Surat yuklash</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleSitePhotoSelect('about', e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Contact Channels */}
            <div className="border-t border-black/10 pt-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9D7B38]">
                3. Aloqa Kanallari (Telegram, Telefon, Ofis)
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="site-telegram" className="block text-xs font-medium">
                    Telegram havolasi
                  </label>
                  <input
                    id="site-telegram"
                    type="url"
                    value={siteDraft.telegramUrl}
                    onChange={(e) => setSiteDraft({ ...siteDraft, telegramUrl: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="site-phone-display" className="block text-xs font-medium">
                    Telefon (ko‘rinishi)
                  </label>
                  <input
                    id="site-phone-display"
                    type="text"
                    value={siteDraft.phoneDisplay}
                    onChange={(e) => setSiteDraft({ ...siteDraft, phoneDisplay: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="site-phone-href" className="block text-xs font-medium">
                    Telefon havolasi (tel:...)
                  </label>
                  <input
                    id="site-phone-href"
                    type="text"
                    value={siteDraft.phoneHref}
                    onChange={(e) => setSiteDraft({ ...siteDraft, phoneHref: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="site-whatsapp" className="block text-xs font-medium">
                    WhatsApp raqami (ixtiyoriy)
                  </label>
                  <input
                    id="site-whatsapp"
                    type="text"
                    value={siteDraft.whatsappNumber}
                    onChange={(e) => setSiteDraft({ ...siteDraft, whatsappNumber: e.target.value })}
                    placeholder="998889990015"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium">Ofis / Xizmat manzili (UZ)</label>
                  <input
                    type="text"
                    value={siteDraft.officeAddressUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, officeAddressUz: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium">Ish vaqti (UZ)</label>
                  <input
                    type="text"
                    value={siteDraft.workingHoursUz}
                    onChange={(e) => setSiteDraft({ ...siteDraft, workingHoursUz: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Brand, Logo, Socials & Google SEO */}
            <div className="border-t border-black/10 pt-5 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9D7B38]">
                4. Brend, Logotip, Ijtimoiy Tarmoqlar va Google SEO
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium">Sayt nomi (Brand)</label>
                  <input
                    type="text"
                    value={siteDraft.siteName || 'IMPERIYA TRAVEL.UZ'}
                    onChange={(e) => setSiteDraft({ ...siteDraft, siteName: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Instagram URL</label>
                  <input
                    type="url"
                    value={siteDraft.instagramUrl || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, instagramUrl: e.target.value })}
                    placeholder="https://instagram.com/..."
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Facebook URL</label>
                  <input
                    type="url"
                    value={siteDraft.facebookUrl || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, facebookUrl: e.target.value })}
                    placeholder="https://facebook.com/..."
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">YouTube URL</label>
                  <input
                    type="url"
                    value={siteDraft.youtubeUrl || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, youtubeUrl: e.target.value })}
                    placeholder="https://youtube.com/..."
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Google Analytics 4 ID</label>
                  <input
                    type="text"
                    value={siteDraft.googleAnalyticsId || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, googleAnalyticsId: e.target.value })}
                    placeholder="G-XXXXXXXXXX"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">Google Search Console Code</label>
                  <input
                    type="text"
                    value={siteDraft.gscVerification || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, gscVerification: e.target.value })}
                    placeholder="google-site-verification token"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-3">
                  {(pendingLogoPhoto || siteDraft.logoUrl) && (
                    <img
                      src={pendingLogoPhoto || siteDraft.logoUrl}
                      alt="Logo preview"
                      className="h-12 w-12 rounded-lg border border-black/15 object-cover"
                    />
                  )}
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-black/15 px-3 py-2 text-xs font-semibold hover:border-[#0A0A0B]">
                    <ImagePlus className="h-4 w-4" />
                    <span>Logotip yuklash</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleSitePhotoSelect('logo', e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium">SEO Title (UZ)</label>
                  <input
                    type="text"
                    value={siteDraft.seoTitleUz || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, seoTitleUz: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">SEO Title (RU)</label>
                  <input
                    type="text"
                    value={siteDraft.seoTitleRu || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, seoTitleRu: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">SEO Title (EN)</label>
                  <input
                    type="text"
                    value={siteDraft.seoTitleEn || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, seoTitleEn: e.target.value })}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">SEO Description (UZ)</label>
                  <textarea
                    rows={2}
                    value={siteDraft.seoDescriptionUz || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, seoDescriptionUz: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">SEO Description (RU)</label>
                  <textarea
                    rows={2}
                    value={siteDraft.seoDescriptionRu || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, seoDescriptionRu: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium">SEO Description (EN)</label>
                  <textarea
                    rows={2}
                    value={siteDraft.seoDescriptionEn || ''}
                    onChange={(e) => setSiteDraft({ ...siteDraft, seoDescriptionEn: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {siteSaveErr && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {siteSaveErr}
              </div>
            )}
            {siteSaveMsg && (
              <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                {siteSaveMsg}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSite}
                className="min-h-[44px] rounded-lg bg-[#0A0A0B] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
              >
                {savingSite ? 'Saqlanmoqda...' : 'Sayt sozlamalarini saqlash'}
              </button>
            </div>
          </form>

          {/* Change Admin Password */}
          <form
            onSubmit={handleChangeAdminPassword}
            className="rounded-xl border border-black/10 bg-white p-5 sm:p-6 space-y-4 max-w-2xl"
          >
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-[#9D7B38]" />
              <h2 className="font-display text-xl font-semibold text-[#111113]">
                Administrator Parolini Almashtirish
              </h2>
            </div>
            <p className="text-xs text-[#6B6A66]">
              Yangi parol kamida 8 ta belgidan iborat bo‘lishi kerak va serverda scrypt algoritmi bilan xeshlanadi.
            </p>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div>
                <label htmlFor="pw-current" className="block text-xs font-medium">
                  Joriy parol
                </label>
                <input
                  id="pw-current"
                  type="password"
                  required
                  value={currentAdminPw}
                  onChange={(e) => setCurrentAdminPw(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="pw-new" className="block text-xs font-medium">
                  Yangi parol
                </label>
                <input
                  id="pw-new"
                  type="password"
                  required
                  value={newAdminPw}
                  onChange={(e) => setNewAdminPw(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="pw-confirm" className="block text-xs font-medium">
                  Yangi parolni tasdiqlang
                </label>
                <input
                  id="pw-confirm"
                  type="password"
                  required
                  value={confirmNewAdminPw}
                  onChange={(e) => setConfirmNewAdminPw(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-black/15 px-3 py-2 text-xs"
                />
              </div>
            </div>

            {pwErr && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {pwErr}
              </div>
            )}
            {pwMsg && (
              <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                {pwMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={changingPw}
              className="min-h-[42px] rounded-lg bg-[#0A0A0B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#C8A45D] hover:text-[#0A0A0B] disabled:opacity-50"
            >
              {changingPw ? 'Yangilanmoqda...' : 'Parolni yangilash'}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
