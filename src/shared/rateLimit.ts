import crypto from 'node:crypto';
import net from 'node:net';

export const CONFIRMATION_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface BucketEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Map<string, BucketEntry>>();
const MAX_KEYS_PER_BUCKET = 2000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface SharedRateLimitOutcome extends RateLimitResult {
  available: boolean;
  error?: string;
}

export interface SupabaseRpcClientLike {
  rpc: (
    fn: string,
    args?: Record<string, unknown>
  ) => PromiseLike<{ data: unknown; error: { message?: string } | null }>;
}

export function checkRateLimit(
  bucketName: string,
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): RateLimitResult {
  let store = buckets.get(bucketName);
  if (!store) {
    store = new Map<string, BucketEntry>();
    buckets.set(bucketName, store);
  }

  if (store.size > MAX_KEYS_PER_BUCKET) {
    for (const [k, entry] of store.entries()) {
      if (entry.resetAt <= now) store.delete(k);
    }
    if (store.size > MAX_KEYS_PER_BUCKET) {
      store.clear();
    }
  }

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export async function enforceSharedRateLimit(
  supabase: SupabaseRpcClientLike | null | undefined,
  params: {
    bucket: string;
    key: string;
    limit: number;
    windowMs: number;
  }
): Promise<SharedRateLimitOutcome> {
  if (!supabase) {
    return {
      available: false,
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(params.windowMs / 1000)),
      error: 'Shared rate limiter requires active Supabase service client',
    };
  }

  try {
    const { data, error } = await supabase.rpc('check_rate_limit_atomic', {
      p_bucket: params.bucket.slice(0, 64),
      p_key: params.key.slice(0, 128),
      p_limit: params.limit,
      p_window_ms: params.windowMs,
    });

    if (error) {
      return {
        available: false,
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil(params.windowMs / 1000)),
        error: error.message || 'Rate limiter RPC failed',
      };
    }

    const row = Array.isArray(data)
      ? (data[0] as Record<string, unknown> | undefined)
      : (data as Record<string, unknown> | null);

    if (!row || typeof row.allowed !== 'boolean') {
      return {
        available: false,
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil(params.windowMs / 1000)),
        error: 'Malformed rate limiter RPC response',
      };
    }

    return {
      available: true,
      allowed: row.allowed,
      remaining: typeof row.remaining === 'number' ? row.remaining : 0,
      retryAfterSeconds:
        typeof row.retry_after_seconds === 'number' && row.retry_after_seconds > 0
          ? row.retry_after_seconds
          : Math.max(1, Math.ceil(params.windowMs / 1000)),
    };
  } catch (err) {
    return {
      available: false,
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(params.windowMs / 1000)),
      error: err instanceof Error ? err.message : 'Rate limiter RPC exception',
    };
  }
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}

function normalizeCandidateIp(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let candidate = raw.trim();
  if (!candidate || candidate.toLowerCase() === 'unknown') return null;
  if (candidate.startsWith('::ffff:')) {
    candidate = candidate.slice(7);
  }
  const bracketMatch = candidate.match(/^\[([0-9a-fA-F:]+)\](?::\d+)?$/);
  if (bracketMatch) {
    candidate = bracketMatch[1];
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    candidate = candidate.split(':')[0];
  }
  return net.isIP(candidate) ? candidate.slice(0, 64) : null;
}

export function getClientIp(headers: Record<string, string | string[] | undefined>, fallback = 'unknown'): string {
  // 1. Prefer platform-injected proxy headers that cannot be forged by external clients on Vercel / Cloudflare
  const vercelFwd = headers['x-vercel-forwarded-for'];
  const rawVercel = Array.isArray(vercelFwd) ? vercelFwd[0] : vercelFwd;
  if (typeof rawVercel === 'string') {
    const ip = normalizeCandidateIp(rawVercel.split(',')[0]);
    if (ip) return ip;
  }

  const cfIp = headers['cf-connecting-ip'];
  const rawCf = Array.isArray(cfIp) ? cfIp[0] : cfIp;
  const normalizedCf = normalizeCandidateIp(rawCf);
  if (normalizedCf) return normalizedCf;

  // 2. When Express trust proxy or direct socket provides a valid fallback IP, trust it before untrusted XFF
  const normalizedFallback = normalizeCandidateIp(fallback);
  if (normalizedFallback && normalizedFallback !== '127.0.0.1' && normalizedFallback !== '::1') {
    return normalizedFallback;
  }

  const realIp = headers['x-real-ip'];
  const rawReal = Array.isArray(realIp) ? realIp[0] : realIp;
  const normalizedReal = normalizeCandidateIp(rawReal);
  if (normalizedReal) return normalizedReal;

  const fwd = headers['x-forwarded-for'];
  const rawFwd = Array.isArray(fwd) ? fwd[0] : fwd;
  if (typeof rawFwd === 'string') {
    const first = normalizeCandidateIp(rawFwd.split(',')[0]);
    if (first) return first;
  }

  return normalizedFallback || 'unknown';
}

export function generateBookingCredentials(now = Date.now()): {
  bookingCode: string;
  confirmationToken: string;
  confirmationTokenHash: string;
  confirmationTokenExpiresAt: string;
} {
  const bookingCode = `BK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const confirmationToken = crypto.randomBytes(24).toString('base64url');
  const confirmationTokenHash = hashConfirmationToken(confirmationToken);
  const confirmationTokenExpiresAt = new Date(now + CONFIRMATION_TOKEN_TTL_MS).toISOString();
  return {
    bookingCode,
    confirmationToken,
    confirmationTokenHash,
    confirmationTokenExpiresAt,
  };
}

export function isConfirmationTokenExpired(
  expiresAt: string | null | undefined,
  createdAt?: string | null,
  now = Date.now()
): boolean {
  if (expiresAt) {
    const parsed = Date.parse(expiresAt);
    if (!Number.isFinite(parsed)) return true;
    return now > parsed;
  }
  if (createdAt) {
    const createdMs = Date.parse(createdAt);
    if (!Number.isFinite(createdMs)) return true;
    return now > createdMs + CONFIRMATION_TOKEN_TTL_MS;
  }
  return false;
}

export function hashConfirmationToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function verifyConfirmationTokenHash(providedToken: string, storedHash: string | null | undefined): boolean {
  if (!providedToken || !storedHash || !/^[a-f0-9]{64}$/i.test(storedHash)) {
    return false;
  }
  const providedBuf = Buffer.from(hashConfirmationToken(providedToken), 'hex');
  const storedBuf = Buffer.from(storedHash.toLowerCase(), 'hex');
  if (providedBuf.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, storedBuf);
}

export function maskPersonName(fullName: string): string {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Guest';
  return cleaned
    .split(' ')
    .slice(0, 3)
    .map((part) => {
      if (part.length <= 1) return '*';
      if (part.length === 2) return `${part[0]}*`;
      return `${part[0]}${'*'.repeat(Math.min(5, part.length - 2))}${part[part.length - 1]}`;
    })
    .join(' ');
}
