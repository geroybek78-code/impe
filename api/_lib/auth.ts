import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseServiceClient } from './supabase.ts';
import type { VercelRequest, VercelResponse } from './types.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const raw =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.ADMIN_PASSCODE?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    EPHEMERAL_FALLBACK_SECRET;
  return crypto.createHash('sha256').update(`imperiya-admin-session-v1:${raw}`).digest('hex');
}

export function hashPasscodeScrypt(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscodeScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function timingSafeMatch(a: string, b: string): boolean {
  const ah = crypto.createHash('sha256').update(a).digest();
  const bh = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ah, bh);
}

export function signVercelPasscodeToken(): { token: string; expiresAt: string } {
  const expiresAtMs = Date.now() + 1000 * 60 * 60 * 12;
  const payload = Buffer.from(JSON.stringify({ exp: expiresAtMs, role: 'admin' })).toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return {
    token: `vadm_${payload}.${sig}`,
    expiresAt: new Date(expiresAtMs).toISOString(),
  };
}

function verifyVercelPasscodeToken(token: string): boolean {
  if (!token.startsWith('vadm_')) return false;
  const body = token.slice('vadm_'.length);
  const parts = body.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  if (!timingSafeMatch(sig, expected)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: number;
      role?: string;
    };
    return Boolean(decoded.role === 'admin' && decoded.exp && decoded.exp > Date.now());
  } catch {
    return false;
  }
}

export interface VerifiedAdminContext {
  supabase: SupabaseClient;
  userId: string | null;
  email: string | null;
}

export async function requireVercelAdmin(
  req: VercelRequest,
  res: VercelResponse
): Promise<VerifiedAdminContext | null> {
  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    res.status(503).json({ error: 'Supabase server environment variables are not configured' });
    return null;
  }

  const header = req.headers.authorization;
  const authHeader = Array.isArray(header) ? header[0] : header;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing admin Bearer token' });
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty admin token' });
    return null;
  }

  if (verifyVercelPasscodeToken(token)) {
    return { supabase, userId: null, email: 'passcode-admin' };
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userData?.user) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired Supabase session' });
    return null;
  }

  const user = userData.user;
  const { data: roleRow } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .in('role', ['admin', 'editor'])
    .maybeSingle();

  const allowedEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const userEmail = (user.email || '').toLowerCase();
  const emailAuthorized = Boolean(userEmail && allowedEmails.includes(userEmail));

  if (!roleRow && !emailAuthorized) {
    res.status(403).json({
      error: 'Forbidden: Account does not have administrator privileges in user_roles.',
    });
    return null;
  }

  if (!roleRow && emailAuthorized) {
    await supabase
      .from('user_roles')
      .upsert({ user_id: user.id, role: 'admin' }, { onConflict: 'user_id,role' });
  }

  return { supabase, userId: user.id, email: user.email || null };
}

export function detectImageExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export function escapeCsvCell(raw: string | number | null | undefined): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}
