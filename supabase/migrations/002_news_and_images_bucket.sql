-- IMPERIYA TRAVEL.UZ — Incremental Migration (002_news_and_images_bucket.sql)
-- Safe to run on top of an existing 001_initial_schema.sql database.

-- 1. Ensure `images` Storage bucket exists with public read + admin write/update/delete RLS
INSERT INTO storage.buckets (id, name, public)
VALUES ('images', 'images', TRUE)
ON CONFLICT (id) DO UPDATE SET public = TRUE;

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

-- 2. Allow 'site' category in public.media
ALTER TABLE public.media DROP CONSTRAINT IF EXISTS media_category_check;
ALTER TABLE public.media ADD CONSTRAINT media_category_check
  CHECK (category IN ('tour', 'hotel', 'destination', 'offer', 'brand', 'site', 'general'));

-- 3. News & Announcements table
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

DROP TRIGGER IF EXISTS trg_news_updated_at ON public.news;
CREATE TRIGGER trg_news_updated_at
  BEFORE UPDATE ON public.news
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published news" ON public.news;
DROP POLICY IF EXISTS "Admin manage news" ON public.news;

CREATE POLICY "Public read published news" ON public.news
  FOR SELECT USING (is_published = TRUE);
CREATE POLICY "Admin manage news" ON public.news
  FOR ALL USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 4. Ensure Realtime covers news and all content tables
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
