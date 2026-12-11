-- IMPERIYA TRAVEL.UZ — Supabase Initial Production Schema (001_initial_schema.sql)
-- Execute inside Supabase SQL Editor or via `supabase db push`.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Languages
CREATE TABLE IF NOT EXISTS public.languages (
  code TEXT PRIMARY KEY CHECK (code IN ('uz', 'ru', 'en')),
  name TEXT NOT NULL,
  native_name TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order SMALLINT NOT NULL DEFAULT 0
);

-- 2. Profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'uz' REFERENCES public.languages(code),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. User Roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'editor', 'customer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

-- Helper for RLS admin check
CREATE OR REPLACE FUNCTION public.is_admin(uid UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = uid AND role IN ('admin', 'editor')
  );
$$;

-- 4. Destinations
CREATE TABLE IF NOT EXISTS public.destinations (
  id TEXT PRIMARY KEY,
  country TEXT NOT NULL,
  city TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT 'Global',
  description_uz TEXT NOT NULL DEFAULT '',
  description_ru TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL DEFAULT 0,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 0,
  cover_image_url TEXT,
  category TEXT NOT NULL DEFAULT 'Luxury Travel',
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Hotels
CREATE TABLE IF NOT EXISTS public.hotels (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  city TEXT NOT NULL,
  stars SMALLINT NOT NULL DEFAULT 5 CHECK (stars BETWEEN 1 AND 5),
  location TEXT NOT NULL DEFAULT '',
  description_uz TEXT NOT NULL DEFAULT '',
  description_ru TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_website TEXT NOT NULL DEFAULT '',
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Tours
CREATE TABLE IF NOT EXISTS public.tours (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL,
  destination TEXT NOT NULL,
  destination_id TEXT REFERENCES public.destinations(id) ON DELETE SET NULL,
  hotel_id TEXT REFERENCES public.hotels(id) ON DELETE SET NULL,
  hotel_name TEXT NOT NULL,
  hotel_stars SMALLINT NOT NULL CHECK (hotel_stars BETWEEN 1 AND 5),
  hotel_photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  hotel_gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  tour_photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  hotel_location TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL DEFAULT 0,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 0,
  official_website TEXT NOT NULL DEFAULT '',
  duration_nights SMALLINT NOT NULL CHECK (duration_nights BETWEEN 1 AND 60),
  departure_city TEXT NOT NULL DEFAULT 'Toshkent (TAS)',
  departure_date DATE,
  return_date DATE,
  available_dates JSONB NOT NULL DEFAULT '[]'::jsonb,
  available_places INTEGER CHECK (available_places IS NULL OR available_places >= 0),
  price NUMERIC(14, 2),
  price_usd NUMERIC(12, 2),
  price_uzs NUMERIC(16, 0),
  price_per_person NUMERIC(14, 2),
  price_for_two NUMERIC(14, 2),
  price_valid_until DATE,
  last_verified_at DATE,
  supplier_info TEXT,
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'EUR', 'UZS')),
  price_status TEXT NOT NULL DEFAULT 'on_request' CHECK (price_status IN ('verified', 'on_request')),
  meal_plan TEXT NOT NULL DEFAULT 'BB' CHECK (meal_plan IN ('RO', 'BB', 'HB', 'FB', 'AI', 'UAI')),
  flight_info TEXT,
  transfer_info TEXT,
  insurance_info TEXT,
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  included_services JSONB NOT NULL DEFAULT '[]'::jsonb,
  excluded_services JSONB NOT NULL DEFAULT '[]'::jsonb,
  description_uz TEXT NOT NULL DEFAULT '',
  description_ru TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified')),
  publication_status TEXT NOT NULL DEFAULT 'published' CHECK (publication_status IN ('published', 'draft')),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_special_offer BOOLEAN NOT NULL DEFAULT FALSE,
  special_offer_note TEXT,
  source_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tours_country ON public.tours (country);
CREATE INDEX IF NOT EXISTS idx_tours_destination ON public.tours (destination);
CREATE INDEX IF NOT EXISTS idx_tours_stars ON public.tours (hotel_stars);
CREATE INDEX IF NOT EXISTS idx_tours_publication ON public.tours (publication_status, is_available);

-- 7. Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL UNIQUE,
  confirmation_token_hash TEXT,
  confirmation_token_expires_at TIMESTAMPTZ,
  tour_id TEXT NOT NULL REFERENCES public.tours(id) ON DELETE RESTRICT,
  tour_title_snapshot TEXT NOT NULL,
  country_snapshot TEXT NOT NULL DEFAULT '',
  hotel_snapshot TEXT NOT NULL DEFAULT '',
  customer_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  adults_count SMALLINT NOT NULL DEFAULT 2 CHECK (adults_count BETWEEN 1 AND 20),
  children_count SMALLINT NOT NULL DEFAULT 0 CHECK (children_count BETWEEN 0 AND 15),
  travelers_count SMALLINT NOT NULL CHECK (travelers_count BETWEEN 1 AND 35),
  departure_date DATE NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'confirmed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_token_expiry ON public.bookings (booking_code, confirmation_token_expires_at) WHERE confirmation_token_hash IS NOT NULL;

-- 8. Reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL DEFAULT '',
  tour_id TEXT NOT NULL DEFAULT 'IMP-001',
  author_name TEXT NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  photo_url TEXT,
  destination_note TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Offers
CREATE TABLE IF NOT EXISTS public.offers (
  id TEXT PRIMARY KEY,
  title_uz TEXT NOT NULL,
  title_ru TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT 'DEMO',
  country TEXT NOT NULL DEFAULT '',
  destination TEXT NOT NULL DEFAULT '',
  discount_text TEXT NOT NULL DEFAULT '',
  valid_until DATE,
  description_uz TEXT NOT NULL DEFAULT '',
  description_ru TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  tour_id TEXT REFERENCES public.tours(id) ON DELETE SET NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Website Settings
CREATE TABLE IF NOT EXISTS public.website_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. News & Announcements
CREATE TABLE IF NOT EXISTS public.news (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_uz TEXT NOT NULL,
  title_ru TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  summary_uz TEXT NOT NULL DEFAULT '',
  summary_ru TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL DEFAULT '',
  body_uz TEXT NOT NULL DEFAULT '',
  body_ru TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'news' CHECK (category IN ('news', 'announcement')),
  image_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_news_published ON public.news (is_published, published_at DESC);

-- 12. Media
CREATE TABLE IF NOT EXISTS public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  storage_path TEXT NOT NULL DEFAULT '',
  bucket TEXT NOT NULL DEFAULT 'images',
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('tour', 'hotel', 'destination', 'offer', 'brand', 'site', 'general')),
  alt_text TEXT NOT NULL DEFAULT '',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Updated-at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['profiles','destinations','hotels','tours','bookings','reviews','offers','news','website_settings'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();', tbl, tbl);
  END LOOP;
END $$;

-- Row Level Security (RLS)
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;

-- Public Read Policies (only published/approved records)
DROP POLICY IF EXISTS "Public read languages" ON public.languages;
CREATE POLICY "Public read languages" ON public.languages FOR SELECT USING (is_enabled = TRUE);
DROP POLICY IF EXISTS "Public read destinations" ON public.destinations;
CREATE POLICY "Public read destinations" ON public.destinations FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Public read published hotels" ON public.hotels;
CREATE POLICY "Public read published hotels" ON public.hotels FOR SELECT USING (is_published = TRUE);
DROP POLICY IF EXISTS "Public read published tours" ON public.tours;
CREATE POLICY "Public read published tours" ON public.tours FOR SELECT USING (is_available = TRUE AND publication_status = 'published');
DROP POLICY IF EXISTS "Public read approved reviews" ON public.reviews;
CREATE POLICY "Public read approved reviews" ON public.reviews FOR SELECT USING (is_approved = TRUE);
DROP POLICY IF EXISTS "Public read published offers" ON public.offers;
CREATE POLICY "Public read published offers" ON public.offers FOR SELECT USING (is_published = TRUE);
DROP POLICY IF EXISTS "Public read published news" ON public.news;
CREATE POLICY "Public read published news" ON public.news FOR SELECT USING (is_published = TRUE);
DROP POLICY IF EXISTS "Public read website settings" ON public.website_settings;
CREATE POLICY "Public read website settings" ON public.website_settings FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Public read media" ON public.media;
CREATE POLICY "Public read media" ON public.media FOR SELECT USING (TRUE);

-- Bookings are submitted only through the rate-limited server API (service role)
-- so anonymous clients cannot bypass validation or enumerate guest records.

-- Profile self policies
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
DROP POLICY IF EXISTS "Admin read roles" ON public.user_roles;
CREATE POLICY "Admin read roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- Admin Full Management Policies
DROP POLICY IF EXISTS "Admin manage languages" ON public.languages;
CREATE POLICY "Admin manage languages" ON public.languages FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage destinations" ON public.destinations;
CREATE POLICY "Admin manage destinations" ON public.destinations FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage hotels" ON public.hotels;
CREATE POLICY "Admin manage hotels" ON public.hotels FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage tours" ON public.tours;
CREATE POLICY "Admin manage tours" ON public.tours FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage bookings" ON public.bookings;
CREATE POLICY "Admin manage bookings" ON public.bookings FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage reviews" ON public.reviews;
CREATE POLICY "Admin manage reviews" ON public.reviews FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage offers" ON public.offers;
CREATE POLICY "Admin manage offers" ON public.offers FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage news" ON public.news;
CREATE POLICY "Admin manage news" ON public.news FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage website_settings" ON public.website_settings;
CREATE POLICY "Admin manage website_settings" ON public.website_settings FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
DROP POLICY IF EXISTS "Admin manage media" ON public.media;
CREATE POLICY "Admin manage media" ON public.media FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- Supabase Storage bucket setup (`images`: public read, admin-only write/update/delete)
INSERT INTO storage.buckets (id, name, public)
VALUES ('images', 'images', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

DROP POLICY IF EXISTS "Public read travel media" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload travel media" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete travel media" ON storage.objects;
DROP POLICY IF EXISTS "Public read images bucket" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload images bucket" ON storage.objects;
DROP POLICY IF EXISTS "Admin update images bucket" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete images bucket" ON storage.objects;

CREATE POLICY "Public read images bucket" ON storage.objects
  FOR SELECT USING (bucket_id = 'images');
CREATE POLICY "Admin upload images bucket" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'images' AND public.is_admin(auth.uid()));
CREATE POLICY "Admin update images bucket" ON storage.objects
  FOR UPDATE USING (bucket_id = 'images' AND public.is_admin(auth.uid()))
  WITH CHECK (bucket_id = 'images' AND public.is_admin(auth.uid()));
CREATE POLICY "Admin delete images bucket" ON storage.objects
  FOR DELETE USING (bucket_id = 'images' AND public.is_admin(auth.uid()));

-- Enable Supabase Realtime for live website sync
DO $$
DECLARE rt_tbl TEXT;
BEGIN
  FOREACH rt_tbl IN ARRAY ARRAY['tours','hotels','offers','news','destinations','reviews','website_settings'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', rt_tbl);
    EXCEPTION WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;

-- 13. Persistent Atomic Rate Limits (service-role / RPC only)
CREATE TABLE IF NOT EXISTS public.rate_limits (
  bucket TEXT NOT NULL,
  key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  reset_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (bucket, key)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON public.rate_limits (reset_at);
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_rate_limit_atomic(
  p_bucket TEXT,
  p_key TEXT,
  p_limit INTEGER,
  p_window_ms BIGINT
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining INTEGER,
  retry_after_seconds INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := clock_timestamp();
  v_window INTERVAL := GREATEST(p_window_ms, 1000) * INTERVAL '1 millisecond';
  v_count INTEGER;
  v_reset_at TIMESTAMPTZ;
  v_retry INTEGER;
BEGIN
  IF p_bucket IS NULL OR btrim(p_bucket) = '' OR p_key IS NULL OR btrim(p_key) = '' THEN
    RAISE EXCEPTION 'bucket and key must be non-empty';
  END IF;

  IF p_limit < 1 THEN
    RETURN QUERY SELECT FALSE, 0, GREATEST(1, CEIL(GREATEST(p_window_ms, 1000)::NUMERIC / 1000.0)::INTEGER);
    RETURN;
  END IF;

  INSERT INTO public.rate_limits AS rl (bucket, key, count, reset_at, updated_at)
  VALUES (left(btrim(p_bucket), 64), left(btrim(p_key), 128), 1, v_now + v_window, v_now)
  ON CONFLICT (bucket, key) DO UPDATE
    SET count = CASE
          WHEN rl.reset_at <= v_now THEN 1
          ELSE LEAST(p_limit + 1, rl.count + 1)
        END,
        reset_at = CASE
          WHEN rl.reset_at <= v_now THEN v_now + v_window
          ELSE rl.reset_at
        END,
        updated_at = v_now
  RETURNING count, reset_at
  INTO v_count, v_reset_at;

  v_retry := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_reset_at - v_now)))::INTEGER);

  IF (abs(hashtext(p_key)) % 25) = 0 THEN
    DELETE FROM public.rate_limits WHERE reset_at < v_now - INTERVAL '1 hour';
  END IF;

  IF v_count > p_limit THEN
    RETURN QUERY SELECT FALSE, 0, v_retry;
    RETURN;
  END IF;

  RETURN QUERY SELECT TRUE, GREATEST(0, p_limit - v_count), v_retry;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit_atomic(TEXT, TEXT, INTEGER, BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit_atomic(TEXT, TEXT, INTEGER, BIGINT) TO service_role;

-- 14. Admin Passcode Config (service-role only, never exposed to anon/authenticated)
CREATE TABLE IF NOT EXISTS public.admin_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_config FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.admin_config TO service_role;

