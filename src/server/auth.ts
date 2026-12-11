import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

const ADMIN_PASSWORD_KEY = 'admin_password_hash';
const ADMIN_USERNAME_KEY = 'admin_username';
const ADMIN_ENV_SNAPSHOT_KEY = 'admin_env_passcode_snapshot';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function getConfigValue(key: string): string | null {
  const row = db
    .prepare('SELECT value FROM admin_config WHERE key = ?')
    .get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

function isEnvOverrideActive(): boolean {
  const storedHash = getConfigValue(ADMIN_PASSWORD_KEY);
  if (storedHash) {
    return false;
  }
  return Boolean(process.env.ADMIN_PASSCODE?.trim());
}

export function getExpectedAdminUsername(): string {
  return (
    getConfigValue(ADMIN_USERNAME_KEY)?.trim() ||
    process.env.ADMIN_USERNAME?.trim() ||
    'impe'
  );
}

export function verifyAdminUsername(username?: string): boolean {
  if (typeof username !== 'string' || !username.trim()) return false;
  return timingSafeStringMatch(
    username.trim().toLowerCase(),
    getExpectedAdminUsername().toLowerCase()
  );
}

export function ensureInitialAdminPasswordFromEnv(): void {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) return;

  const existing = getConfigValue(ADMIN_PASSWORD_KEY);
  if (existing) return;

  const initialPassword = process.env.INITIAL_ADMIN_PASSWORD?.trim();
  if (!initialPassword || initialPassword.length < 8) return;

  const hashed = hashPassword(initialPassword);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO admin_config (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO NOTHING`
  ).run(ADMIN_PASSWORD_KEY, hashed, now);
}

export function getAdminAuthStatus(): { configured: boolean; envOverride: boolean } {
  if (isEnvOverrideActive()) {
    return { configured: true, envOverride: true };
  }
  const storedHash = getConfigValue(ADMIN_PASSWORD_KEY);
  return { configured: Boolean(storedHash), envOverride: false };
}

export function claimInitialAdminPassword(
  password: string,
  username?: string
): { ok: boolean; error?: string } {
  if (isEnvOverrideActive()) {
    return { ok: false, error: 'Admin passcode is managed via server environment.' };
  }
  if (password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }

  const existing = getConfigValue(ADMIN_PASSWORD_KEY);
  if (existing) {
    return { ok: false, error: 'Admin password has already been claimed.' };
  }

  const cleanUsername =
    typeof username === 'string' && username.trim()
      ? username.trim().slice(0, 64)
      : process.env.ADMIN_USERNAME?.trim() || 'impe';
  const hashed = hashPassword(password);
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO admin_config (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO NOTHING`
    )
    .run(ADMIN_PASSWORD_KEY, hashed, now);

  if (res.changes === 0) {
    return { ok: false, error: 'Admin password has already been claimed.' };
  }
  db.prepare(
    `INSERT INTO admin_config (key, value, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(key) DO NOTHING`
  ).run(ADMIN_USERNAME_KEY, cleanUsername, now);
  return { ok: true };
}

export function verifyAdminPassword(password: string): boolean {
  const storedHash = getConfigValue(ADMIN_PASSWORD_KEY);
  if (storedHash) {
    return verifyPasswordHash(password, storedHash);
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    return timingSafeStringMatch(password, envPass);
  }
  return false;
}

export function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): { ok: boolean; error?: string; token?: string; expiresAt?: string } {
  if (!currentPassword || !verifyAdminPassword(currentPassword)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  if (!newPassword || newPassword.length < 8 || newPassword.length > 128) {
    return { ok: false, error: 'New password must be between 8 and 128 characters.' };
  }
  if (currentPassword === newPassword) {
    return { ok: false, error: 'New password must be different from the current password.' };
  }

  const hashed = hashPassword(newPassword);
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO admin_config (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    ).run(ADMIN_PASSWORD_KEY, hashed, now);

    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      db.prepare(
        `INSERT INTO admin_config (key, value, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
      ).run(ADMIN_ENV_SNAPSHOT_KEY, sha256Hex(envPass), now);
    }

    db.prepare('DELETE FROM admin_sessions').run();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const session = createAdminSession();
  return { ok: true, token: session.token, expiresAt: session.expiresAt };
}

export function createAdminSession(): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now.toISOString());
  db.prepare('INSERT INTO admin_sessions (token, created_at, expires_at) VALUES (?, ?, ?)').run(
    token,
    now.toISOString(),
    expiresAt
  );
  return { token, expiresAt };
}

export function revokeAdminSession(token: string): void {
  db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
}

export function isValidAdminToken(token: string): boolean {
  const row = db
    .prepare('SELECT expires_at FROM admin_sessions WHERE token = ?')
    .get(token) as { expires_at: string } | undefined;
  if (!row) return false;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
    return false;
  }
  return true;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing admin token' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token || !isValidAdminToken(token)) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired admin session' });
    return;
  }
  next();
}
