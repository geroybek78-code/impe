# IMPERIYA TRAVEL.UZ — Supabase, GitHub & Vercel Deployment Guide

## 1. Environment Variables

| Variable | Scope | Description |
| --- | --- | --- |
| `APP_URL` | Server | Canonical production URL (e.g., `https://imperiyatravel.uz`) |
| `VITE_SUPABASE_URL` | Client + Server | Supabase project URL (`https://llkzwjseozndvsztqehn.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Client | Supabase public anonymous key (safe for browser with RLS) |
| `SUPABASE_URL` | Server | Supabase project URL for Express / Vercel serverless APIs |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Service role key (**never** prefix with `VITE_` or expose to browser) |
| `SUPABASE_STORAGE_BUCKET` | Server | Public storage bucket name (`images`) |
| `ADMIN_EMAILS` | Server | Comma-separated allowlist of Supabase Auth admin email addresses |
| `ADMIN_SESSION_SECRET` | Server | Long random secret used to sign local/passcode admin session tokens |
| `INITIAL_ADMIN_PASSWORD` | Server | Optional initial password hashed via `scrypt` on first local boot |
| `ADMIN_PASSCODE` | Server | Optional server-level passcode fallback for admin APIs |
| `TELEGRAM_USERNAME` | Server | Official Telegram handle (`Imperialtravel_Andijon`) |
| `WHATSAPP_NUMBER` | Server | Optional WhatsApp phone digits |

## 2. Supabase Database, Auth & Storage (`images`) Setup

1. Open your Supabase project (`https://llkzwjseozndvsztqehn.supabase.co`).
2. Open **SQL Editor** and run `supabase/migrations/001_initial_schema.sql` to create all tables (`languages`, `profiles`, `user_roles`, `destinations`, `hotels`, `tours`, `bookings`, `reviews`, `offers`, `news`, `website_settings`, `media`, `rate_limits`, `admin_config`), triggers, `is_admin()` helper, `check_rate_limit_atomic` RPC, RLS policies, Realtime publication, and the public `images` Storage bucket.
   - For existing deployments, also run `supabase/migrations/002_news_and_images_bucket.sql`, `supabase/migrations/003_security_booking_tokens.sql` (adds `confirmation_token_hash` and removes unrestricted anonymous booking inserts), `supabase/migrations/004_rate_limits_and_token_expiry.sql` (adds 30-day token expiration and atomic shared rate limiting), and `supabase/migrations/005_admin_passcode_config.sql` (enables passcode-only `/admin` login without email).
3. Run `supabase/seed.sql` to populate multilingual metadata, all **26 countries (30 destinations)**, **110 real hotels**, **364 tours (`IMP-001`..`IMP-364`)** ready for admin price & photo upload, sample DEMO offers/news, and default site settings.
4. Verify **Storage -> Buckets**: confirm the bucket named `images` exists and is marked **Public**.
5. Admin Login (No Email Required):
   - Set `ADMIN_PASSCODE` in `.env` / Vercel Environment Variables (and `ADMIN_SESSION_SECRET`), **or** leave `ADMIN_PASSCODE` unset and set your password once directly inside `/admin` on first open (stored securely with `scrypt` in `public.admin_config`).
   - Optionally, if you ever want Supabase Email login as well, add an account in **Authentication -> Users** and insert into `public.user_roles`.

## 3. Deploying from VS Code -> GitHub -> Vercel (Windows CMD / Terminal)

1. Verify unit tests, TypeScript check, and Vite build locally:
   ```cmd
   npm install
   npx --yes tsx --test src/shared/validation.test.ts
   npm run lint
   npm run build
   ```
2. Push your repository to GitHub:
   ```cmd
   git status
   git add .
   git commit -m "Production release: IMPERIYA TRAVEL.UZ"
   git push origin main
   ```
3. Import the GitHub repository in **Vercel**:
   - Framework Preset: **Vite** (`npm run build`, output directory `dist`).
   - Add all environment variables from Section 1 under **Project Settings -> Environment Variables**.
   - `vercel.json` routes `/api/*` to Vercel Serverless Functions (`api/**/*.ts`), rewrites `/sitemap.xml` to `/api/sitemap`, and serves the React Router SPA for frontend routes.
4. Local Preview vs Production Authoritative Storage:
   - In development (`npm run dev`), Node/Express uses local `node:sqlite` (`./data/imperiya.db`) + `./public/uploads/` only when `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are absent. Once Supabase credentials are configured, the backend strictly uses Supabase and never falls back to SQLite.
   - In production (`NODE_ENV=production`) or Vercel Serverless, missing Supabase credentials fail closed with `503` (unless `LOCAL_PREVIEW_MODE=true` is explicitly set for local standalone Node testing). Public booking confirmation verification sends the secret token solely via the `x-booking-token` HTTP header (never query URLs).
