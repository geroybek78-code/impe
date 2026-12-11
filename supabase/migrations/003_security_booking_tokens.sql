-- IMPERIYA TRAVEL.UZ — Security & Booking Confirmation Token Migration (003_security_booking_tokens.sql)
-- Idempotent migration for existing Supabase PostgreSQL deployments.

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS confirmation_token_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_bookings_code ON public.bookings (booking_code);

-- Remove unrestricted anonymous INSERT policy on bookings.
-- Public booking creation must pass through the validated & rate-limited server API (/api/bookings).
DROP POLICY IF EXISTS "Public insert booking" ON public.bookings;
