import crypto from 'node:crypto';
import { pool } from './db.js';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_AUTH_ATTEMPTS = 15;

// Lightweight in-memory brute-force protection for auth endpoints
const attemptsByIp = new Map();

export function checkAuthRateLimit(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  const entry = attemptsByIp.get(key);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    attemptsByIp.set(key, { count: 1, windowStart: now });
    return true;
  }
  entry.count += 1;
  if (entry.count > MAX_AUTH_ATTEMPTS) {
    return false;
  }
  return true;
}

export function clearAuthRateLimit(ip) {
  attemptsByIp.delete(ip || 'unknown');
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generatePairCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let prefix = '';
  for (let i = 0; i < 4; i++) {
    prefix += letters[crypto.randomInt(0, letters.length)];
  }
  const num = crypto.randomInt(1000, 9999);
  return `${prefix}-${num}`;
}

export async function createSession(userId, coupleId) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await pool.query(
    `INSERT INTO sessions (token_hash, user_id, couple_id, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [tokenHash, userId, coupleId, expiresAt.toISOString()]
  );

  // Lazy cleanup of expired sessions
  pool.query('DELETE FROM sessions WHERE expires_at < NOW()').catch(() => {});

  return { token: rawToken, expiresAt: expiresAt.toISOString() };
}

export async function getSessionFromRequest(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken || rawToken.length < 32) return null;

  const tokenHash = hashToken(rawToken);
  const res = await pool.query(
    `SELECT s.token_hash, s.user_id, s.couple_id, s.expires_at,
            u.email, u.display_name, u.partner_id,
            c.*
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     JOIN couples c ON c.id = s.couple_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
    [tokenHash]
  );

  if (res.rows.length === 0) return null;
  return res.rows[0];
}

export async function deleteSession(rawToken) {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
}

export function mapPublicUser(row) {
  return {
    id: row.user_id || row.id,
    email: row.email,
    displayName: row.display_name,
    partnerId: row.partner_id,
    coupleId: row.couple_id,
  };
}
