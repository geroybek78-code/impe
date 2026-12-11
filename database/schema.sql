-- IMPERIYA TRAVEL.UZ — Unified PostgreSQL / Supabase Schema Reference
-- Run these migrations in order inside the Supabase SQL Editor:
--   1) supabase/migrations/001_initial_schema.sql
--   2) supabase/migrations/002_news_and_images_bucket.sql  (if upgrading an older schema)
--   3) supabase/migrations/003_security_booking_tokens.sql (booking confirmation_token_hash + RLS hardening)
--   4) supabase/migrations/004_rate_limits_and_token_expiry.sql (persistent atomic rate_limits RPC + token TTL + search_path)
--   5) supabase/seed.sql                                  (initial DEMO catalog & settings)
--
-- Storage bucket required: `images` (Public bucket, Admin-only INSERT/UPDATE/DELETE RLS).
-- After creating your admin user in Supabase Authentication -> Users, grant access with:
--   INSERT INTO public.user_roles (user_id, role)
--   SELECT id, 'admin' FROM auth.users WHERE email = 'your-admin@example.com'
--   ON CONFLICT (user_id, role) DO NOTHING;

\i ../supabase/migrations/001_initial_schema.sql
