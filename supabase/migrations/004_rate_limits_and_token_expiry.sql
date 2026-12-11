-- IMPERIYA TRAVEL.UZ — Persistent Atomic Rate Limiting, Confirmation Token Expiry & Security Hardening
-- (004_rate_limits_and_token_expiry.sql)

-- 1. Confirmation token expiration on bookings (30-day default TTL)
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS confirmation_token_expires_at TIMESTAMPTZ;

UPDATE public.bookings
SET confirmation_token_expires_at = created_at + INTERVAL '30 days'
WHERE confirmation_token_hash IS NOT NULL
  AND confirmation_token_expires_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_token_expiry
  ON public.bookings (booking_code, confirmation_token_expires_at)
  WHERE confirmation_token_hash IS NOT NULL;

-- 2. Lock down SECURITY DEFINER search_path on is_admin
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

-- 3. Persistent atomic rate limit store (shared across all serverless instances)
CREATE TABLE IF NOT EXISTS public.rate_limits (
  bucket TEXT NOT NULL,
  key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  reset_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (bucket, key)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at
  ON public.rate_limits (reset_at);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Service-role / SECURITY DEFINER RPC only; no anonymous or authenticated table access.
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

-- 4. Explicit Supabase Storage bucket & object path tracking on public.media
ALTER TABLE public.media
  ADD COLUMN IF NOT EXISTS storage_path TEXT NOT NULL DEFAULT '';

ALTER TABLE public.media
  ADD COLUMN IF NOT EXISTS bucket TEXT NOT NULL DEFAULT 'images';
