import { enforceSharedRateLimit, getClientIp } from '../../src/shared/rateLimit.ts';
import { hashPasscodeScrypt, signVercelPasscodeToken } from '../_lib/auth.ts';
import { getSupabaseServiceClient, sendSupabaseQueryError, setNoStore } from '../_lib/supabase.ts';
import type { VercelRequest, VercelResponse } from '../_lib/types.ts';

const ADMIN_PASSWORD_KEY = 'admin_password_hash';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setNoStore(res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return res.status(503).json({ error: 'Supabase database is not configured' });
  }

  if (process.env.ADMIN_PASSCODE?.trim()) {
    return res.status(400).json({ error: 'Admin passcode is managed via server environment.' });
  }

  const ip = getClientIp(req.headers);
  const rate = await enforceSharedRateLimit(supabase, {
    bucket: 'admin-claim',
    key: ip,
    limit: 6,
    windowMs: 15 * 60_000,
  });
  if (!rate.available) {
    return res.status(503).json({
      error:
        'Supabase database schema is not initialized yet. Run migrations 001–005 in the Supabase SQL Editor.',
      schemaReady: false,
    });
  }
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const expectedUsername = (process.env.ADMIN_USERNAME?.trim() || 'impe').toLowerCase();
  if (username && username.toLowerCase() !== expectedUsername) {
    return res.status(400).json({ error: 'Invalid administrator username.' });
  }
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
  }

  const { data: existing, error: lookupErr } = await supabase
    .from('admin_config')
    .select('key')
    .eq('key', ADMIN_PASSWORD_KEY)
    .maybeSingle();

  if (lookupErr) {
    return sendSupabaseQueryError(res, lookupErr, 'Failed to check admin passcode configuration');
  }
  if (existing) {
    return res.status(400).json({ error: 'Admin password has already been claimed.' });
  }

  const hashed = hashPasscodeScrypt(password);
  const { error: insertErr } = await supabase
    .from('admin_config')
    .insert({ key: ADMIN_PASSWORD_KEY, value: hashed });

  if (insertErr) {
    if (insertErr.code === '23505') {
      return res.status(400).json({ error: 'Admin password has already been claimed.' });
    }
    return sendSupabaseQueryError(res, insertErr, 'Failed to store admin passcode');
  }

  const session = signVercelPasscodeToken();
  return res.status(201).json({ token: session.token, expiresAt: session.expiresAt });
}
