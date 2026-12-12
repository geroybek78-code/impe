export type Language = 'uz' | 'ru' | 'en';

export type MealPlan = 'RO' | 'BB' | 'HB' | 'FB' | 'AI' | 'UAI';

export type VerificationStatus = 'verified' | 'unverified';

export type PriceStatus = 'verified' | 'on_request';

export type PublicationStatus = 'published' | 'draft';

export type BookingStatus = 'new' | 'contacted' | 'confirmed' | 'cancelled';

export type TourSortOption = 'default' | 'price_asc' | 'price_desc' | 'newest' | 'stars_desc';

export interface Destination {
  id: string;
  country: string;
  city: string;
  region: string;
  descriptionUz: string;
  descriptionRu: string;
  descriptionEn: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string | null;
  category: string;
  isPopular: boolean;
  tourCount?: number;
  verifiedCount?: number;
}

export interface HotelPhotoItem {
  url: string;
  description: string;
  isMain?: boolean;
}

export interface Hotel {
  id: string;
  name: string;
  country: string;
  city: string;
  stars: number;
  location: string;
  descriptionUz: string;
  descriptionRu: string;
  descriptionEn: string;
  photos: string[];
  facilities: string[];
  officialWebsite: string;
  isDemo: boolean;
  isPublished: boolean;
  updatedAt: string;
  matchedTourId?: string;
  matchedTourSlug?: string;
}

export interface Offer {
  id: string;
  titleUz: string;
  titleRu: string;
  titleEn: string;
  badge: string;
  country: string;
  destination: string;
  discountText: string;
  validUntil: string | null;
  descriptionUz: string;
  descriptionRu: string;
  descriptionEn: string;
  imageUrl: string | null;
  tourId: string | null;
  isPublished: boolean;
  isDemo: boolean;
  updatedAt: string;
}

export type MediaCategory = 'tour' | 'hotel' | 'destination' | 'offer' | 'brand' | 'site' | 'general';

export interface MediaItem {
  id: string;
  filename: string;
  url: string;
  storagePath?: string;
  bucket?: string;
  category: MediaCategory;
  altText: string;
  sizeBytes: number;
  createdAt: string;
}

export interface Tour {
  id: string;
  slug: string;
  title?: string;
  country: string;
  destination: string;
  hotelName: string;
  hotelStars: number;
  hotelPhotos: string[];
  hotelGallery: HotelPhotoItem[];
  tourPhotos?: string[];
  hotelLocation: string;
  latitude: number;
  longitude: number;
  officialWebsite: string;
  durationNights: number;
  departureCity: string;
  departureDate: string | null;
  returnDate: string | null;
  availableDates: string[];
  availablePlaces: number | null;
  price: number | null;
  priceUsd?: number | null;
  priceUzs?: number | null;
  pricePerPerson: number | null;
  priceForTwo: number | null;
  priceValidUntil: string | null;
  lastVerifiedAt: string | null;
  supplierInfo: string | null;
  currency: 'USD' | 'EUR' | 'UZS';
  priceStatus: PriceStatus;
  mealPlan: MealPlan;
  flightInfo: string | null;
  transferInfo: string | null;
  insuranceInfo?: string | null;
  facilities: string[];
  includedServices: string[];
  excludedServices: string[];
  descriptionUz: string;
  descriptionRu: string;
  descriptionEn: string;
  verificationStatus: VerificationStatus;
  publicationStatus?: PublicationStatus;
  isDemo?: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  isSpecialOffer: boolean;
  specialOfferNote: string | null;
  sourceNote: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  bookingCode: string;
  confirmationToken?: string;
  tourId: string;
  tourTitleSnapshot: string;
  countrySnapshot: string;
  hotelSnapshot: string;
  customerName: string;
  customerNameMasked?: string;
  phoneNumber: string;
  customerEmail?: string;
  adultsCount: number;
  childrenCount: number;
  travelersCount: number;
  departureDate: string;
  message: string;
  status: BookingStatus;
  createdAt: string;
}

export interface PublicBookingConfirmation {
  bookingCode: string;
  tourId: string;
  tourTitleSnapshot: string;
  countrySnapshot: string;
  hotelSnapshot: string;
  customerNameMasked: string;
  adultsCount: number;
  childrenCount: number;
  travelersCount: number;
  departureDate: string;
  status: BookingStatus;
  createdAt: string;
}

export interface Review {
  id: string;
  bookingCode: string;
  tourId: string;
  authorName: string;
  rating: number;
  comment: string;
  photoUrl: string | null;
  destinationNote: string | null;
  isApproved: boolean;
  createdAt: string;
}

export interface SiteSettings {
  siteName?: string;
  logoUrl?: string;
  heroEyebrowUz: string;
  heroEyebrowRu: string;
  heroEyebrowEn: string;
  heroTitleUz: string;
  heroTitleRu: string;
  heroTitleEn: string;
  heroSubtitleUz: string;
  heroSubtitleRu: string;
  heroSubtitleEn: string;
  heroImageUrl: string;
  specialBannerUz: string;
  specialBannerRu: string;
  specialBannerEn: string;
  aboutTitleUz: string;
  aboutTitleRu: string;
  aboutTitleEn: string;
  aboutBodyUz: string;
  aboutBodyRu: string;
  aboutBodyEn: string;
  aboutMissionUz: string;
  aboutMissionRu: string;
  aboutMissionEn: string;
  aboutApproachUz: string;
  aboutApproachRu: string;
  aboutApproachEn: string;
  aboutImageUrl: string;
  telegramUrl: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  instagramUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  enabledLanguages?: Language[];
  seoTitleUz?: string;
  seoTitleRu?: string;
  seoTitleEn?: string;
  seoDescriptionUz?: string;
  seoDescriptionRu?: string;
  seoDescriptionEn?: string;
  googleAnalyticsId?: string;
  gscVerification?: string;
  officeAddressUz: string;
  officeAddressRu: string;
  officeAddressEn: string;
  workingHoursUz: string;
  workingHoursRu: string;
  workingHoursEn: string;
  updatedAt: string;
}

export interface CatalogFilters {
  q?: string;
  country?: string;
  destination?: string;
  stars?: number;
  minPrice?: number;
  maxPrice?: number;
  duration?: number;
  departureDate?: string;
  mealPlan?: MealPlan | '';
  verificationStatus?: VerificationStatus | '';
  availability?: 'available' | 'unavailable' | '';
  featured?: boolean;
  specialOffer?: boolean;
  sort?: TourSortOption;
  page?: number;
  limit?: number;
}

export interface PaginatedToursResponse {
  items: Tour[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  verifiedTotal: number;
}

export type NewsCategory = 'news' | 'announcement';

export interface NewsItem {
  id: string;
  slug: string;
  titleUz: string;
  titleRu: string;
  titleEn: string;
  summaryUz: string;
  summaryRu: string;
  summaryEn: string;
  bodyUz: string;
  bodyRu: string;
  bodyEn: string;
  category: NewsCategory;
  imageUrl: string | null;
  isPublished: boolean;
  isDemo: boolean;
  publishedAt: string;
  updatedAt: string;
}

export interface AdminStats {
  totalTours: number;
  verifiedTours: number;
  availableTours: number;
  unavailableTours: number;
  totalDestinations: number;
  totalHotels?: number;
  publishedOffers?: number;
  newsCount?: number;
  mediaCount?: number;
  totalBookings: number;
  newBookings: number;
  approvedReviews: number;
  pendingReviews: number;
}
