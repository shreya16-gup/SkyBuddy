import crypto from 'node:crypto';
import express from 'express';
import { calculateLevelInfo } from './db.js';

const SESSION_COOKIE = 'skybuddy_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, expectedHash) {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function sanitizeUser(row) {
  if (!row) return null;
  let preferences = { tempUnit: 'C', windUnit: 'kmh', companionName: 'Pip' };
  try {
    preferences = { ...preferences, ...JSON.parse(row.preferences_json || '{}') };
  } catch {
    // keep defaults
  }
  const levelInfo = calculateLevelInfo(row.xp);
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    ...levelInfo,
    preferences,
    createdAt: row.created_at
  };
}

function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = now.getTime() + SESSION_TTL_MS;
  db.prepare(
    'INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(token, userId, expiresAt, now.toISOString());
  return { token, expiresAt };
}

function setSessionCookie(req, res, token, expiresAt) {
  const isSecure =
    process.env.COOKIE_SECURE === 'true' ||
    (process.env.COOKIE_SECURE !== 'false' &&
      process.env.NODE_ENV === 'production' &&
      (req.secure || req.headers['x-forwarded-proto'] === 'https'));

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isSecure),
    expires: new Date(expiresAt),
    path: '/'
  });
}

function createAuthRateLimiter({ windowMs = 15 * 60 * 1000, maxAttempts = 20 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxAttempts) {
      const retryAfter = Math.ceil((recent[0] + windowMs - now) / 1000);
      res.set('Retry-After', String(Math.max(1, retryAfter)));
      return res.status(429).json({
        error: 'Too many authentication attempts. Please wait a few minutes and try again.'
      });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

export function attachAuth(db) {
  return (req, _res, next) => {
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7).trim()
      : null;
    const token = req.cookies?.[SESSION_COOKIE] || bearer;

    if (!token) {
      req.user = null;
      req.sessionToken = null;
      return next();
    }

    const row = db
      .prepare(
        `SELECT s.token, s.expires_at, u.*
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
      .get(token);

    if (!row || row.expires_at < Date.now()) {
      if (row) {
        db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
      }
      req.user = null;
      req.sessionToken = null;
      return next();
    }

    req.user = sanitizeUser(row);
    req.sessionToken = token;
    next();
  };
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  next();
}

export function createAuthRouter(db, rateLimitOpts) {
  const router = express.Router();
  const authLimiter = createAuthRateLimiter(rateLimitOpts);

  const pruneExpiredSessions = () => {
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  };
  pruneExpiredSessions();

  router.get('/me', (req, res) => {
    res.json({ user: req.user || null });
  });

  router.post('/register', authLimiter, (req, res) => {
    pruneExpiredSessions();
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (username.length < 2 || username.length > 24) {
      return res.status(400).json({ error: 'Username must be between 2 and 24 characters.' });
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
      return res.status(400).json({ error: 'Username may only use letters, numbers, underscores, dots, or hyphens.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = db
      .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
      .get(username, email);
    if (existing) {
      return res.status(409).json({ error: 'An account with that username or email already exists.' });
    }

    const { salt, hash } = hashPassword(password);
    const nowIso = new Date().toISOString();

    const insertResult = db
      .prepare(
        `INSERT INTO users (username, email, password_hash, salt, xp, level, created_at)
         VALUES (?, ?, ?, ?, 0, 1, ?)`
      )
      .run(username, email, hash, salt, nowIso);

    const userId = Number(insertResult.lastInsertRowid);
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const { token, expiresAt } = createSession(db, userId);

    setSessionCookie(req, res, token, expiresAt);
    res.status(201).json({ user: sanitizeUser(userRow) });
  });

  router.post('/login', authLimiter, (req, res) => {
    pruneExpiredSessions();
    const identifier = String(req.body?.identifier || req.body?.email || '').trim();
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Please enter your email/username and password.' });
    }

    const userRow = db
      .prepare('SELECT * FROM users WHERE email = ? OR username = ?')
      .get(identifier.toLowerCase(), identifier);

    if (!userRow || !verifyPassword(password, userRow.salt, userRow.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials. Please check and try again.' });
    }

    const { token, expiresAt } = createSession(db, userRow.id);
    setSessionCookie(req, res, token, expiresAt);
    res.json({ user: sanitizeUser(userRow) });
  });

  router.post('/logout', (req, res) => {
    if (req.sessionToken) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken);
    }
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  router.patch('/preferences', requireAuth, (req, res) => {
    const allowedTemp = ['C', 'F'];
    const allowedWind = ['kmh', 'mph'];
    const current = req.user.preferences || {};

    const nextPrefs = {
      tempUnit: allowedTemp.includes(req.body?.tempUnit) ? req.body.tempUnit : current.tempUnit || 'C',
      windUnit: allowedWind.includes(req.body?.windUnit) ? req.body.windUnit : current.windUnit || 'kmh',
      companionName:
        typeof req.body?.companionName === 'string' && req.body.companionName.trim().length > 0
          ? req.body.companionName.trim().slice(0, 20)
          : current.companionName || 'Pip'
    };

    db.prepare('UPDATE users SET preferences_json = ? WHERE id = ?').run(
      JSON.stringify(nextPrefs),
      req.user.id
    );

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: sanitizeUser(updated) });
  });

  return router;
}
