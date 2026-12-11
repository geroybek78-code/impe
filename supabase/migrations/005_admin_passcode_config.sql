-- IMPERIYA TRAVEL.UZ — Admin Passcode Config Migration (005_admin_passcode_config.sql)
-- Adds service-role-only admin_config table so administrators can sign in via passcode without email.

CREATE TABLE IF NOT EXISTS public.admin_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_config FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.admin_config TO service_role;
