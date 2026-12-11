import { enforceSharedRateLimit, getClientIp } from '../../src/shared/rateLimit.ts';
import {
  signVercelPasscodeToken,
  timingSafeMatch,
  verifyPasscodeScrypt,
} from '../_lib/auth.ts';
import { getSupabaseServiceClient, sendSupabaseQueryError, setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return res.status(503).json({ error: 'Supabase database is not configured' });
  }

  const ip = getClientIp(req.headers);
  const rate = await enforceSharedRateLimit(supabase, {
    bucket: 'admin-login',
    key: ip,
    limit: 10,
    windowMs: 15 * 60_000,
  });
  if (!rate.available) {
    return res.status(503).json({
      error:
        'Shared security rate limiter is temporarily unavailable. Ensure database migration 004 has been applied.',
    });
  }
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      error: 'Too many login attempts. Please wait a few minutes and try again.',
    });
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const expectedUsername = (process.env.ADMIN_USERNAME?.trim() || 'impe').toLowerCase();
  if (username && !timingSafeMatch(username.toLowerCase(), expectedUsername)) {
    return res.status(401).json({ error: 'Invalid administrator credentials' });
  }
  if (!password) {
    return res.status(401).json({ error: 'Invalid administrator credentials' });
  }

  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    if (!timingSafeMatch(password, envPass)) {
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }
    const session = signVercelPasscodeToken();
    return res.status(200).json({ token: session.token, expiresAt: session.expiresAt });
  }

  const { data: cfgRow, error: cfgErr } = await supabase
    .from('admin_config')
    .select('value')
    .eq('key', 'admin_password_hash')
    .maybeSingle();

  if (cfgErr) {
    return sendSupabaseQueryError(res, cfgErr, 'Failed to verify administrator credentials');
  }

  const storedHash = typeof cfgRow?.value === 'string' ? cfgRow.value : '';
  if (storedHash) {
    if (!verifyPasscodeScrypt(password, storedHash)) {
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }
    const session = signVercelPasscodeToken();
    return res.status(200).json({ token: session.token, expiresAt: session.expiresAt });
  }

  const initialEnv = process.env.INITIAL_ADMIN_PASSWORD?.trim();
  if (initialEnv && timingSafeMatch(password, initialEnv)) {
    const session = signVercelPasscodeToken();
    return res.status(200).json({ token: session.token, expiresAt: session.expiresAt });
  }

  return res.status(400).json({
    error: 'Admin passcode is not set yet. Refresh the page to set your initial administrator password.',
  });
}
