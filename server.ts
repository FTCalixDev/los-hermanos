import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_APP_DATA } from './src/data/defaults';
import { AppData, Category, Dish, RestaurantConfig, Review } from './src/types';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'restaurant-db.json');

// Session signing key: process.env.SESSION_SECRET with ephemeral in-memory random fallback
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface StoredDatabase {
  data: AppData;
  adminPasscodeHash: string | null;
  tokenVersion: number;
}

// --- Crypto Helpers (Salted scrypt + constant-time comparison) ---
function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptHash(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(passcode, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyEnvPasscode(input: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function signSessionToken(tokenVersion: number): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      v: tokenVersion,
      exp: Date.now() + TOKEN_TTL_MS,
      jti: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string, expectedVersion: number): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      v?: number;
      exp?: number;
    };
    return (
      decoded.role === 'admin' &&
      decoded.v === expectedVersion &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

// --- Input Sanitization & Validation ---
function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizeSafeUrl(val: unknown, maxLen: number, fallback = ''): string {
  const raw = clampStr(val, maxLen, fallback);
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return raw;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function sanitizeDishImage(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('sample:') && /^sample:[a-zA-Z0-9_-]{1,64}$/.test(trimmed)) {
    return trimmed;
  }
  if (
    /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/.test(trimmed) &&
    trimmed.length <= 260000
  ) {
    return trimmed;
  }
  return sanitizeSafeUrl(trimmed, 500, '');
}

function sanitizeId(raw: unknown, prefix: string): string {
  const s = typeof raw === 'string' ? raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100) : '';
  return s.length >= 1 ? s : `${prefix}-${Date.now()}`;
}

function sanitizeConfig(raw: Partial<RestaurantConfig>): RestaurantConfig {
  const d = DEFAULT_APP_DATA.config;
  return {
    name: clampStr(raw.name, 120, d.name) || d.name,
    heroTitle: clampStr(raw.heroTitle, 200, d.heroTitle) || d.heroTitle,
    heroSubtitle: clampStr(raw.heroSubtitle, 300, d.heroSubtitle),
    whatsapp: clampStr(raw.whatsapp, 25, d.whatsapp) || d.whatsapp,
    whatsappDisplay: clampStr(raw.whatsappDisplay, 30, d.whatsappDisplay) || d.whatsappDisplay,
    altPhone: clampStr(raw.altPhone, 30, d.altPhone),
    address: clampStr(raw.address, 160, d.address) || d.address,
    city: clampStr(raw.city, 160, d.city) || d.city,
    lunchHours: clampStr(raw.lunchHours, 40, d.lunchHours) || d.lunchHours,
    dinnerHours: clampStr(raw.dinnerHours, 40, d.dinnerHours) || d.dinnerHours,
    googleMapsUrl: sanitizeSafeUrl(raw.googleMapsUrl, 500, d.googleMapsUrl),
    googleMapsEmbedUrl: sanitizeSafeUrl(raw.googleMapsEmbedUrl, 500, d.googleMapsEmbedUrl),
    googleReviewUrl: sanitizeSafeUrl(raw.googleReviewUrl, 500, d.googleReviewUrl),
    googleRating: clampStr(raw.googleRating, 10, d.googleRating) || d.googleRating,
    googleReviewCount: Math.max(
      0,
      Math.min(100000, Math.round(Number(raw.googleReviewCount ?? d.googleReviewCount) || 0))
    ),
    instagramHandle: clampStr(raw.instagramHandle, 60, d.instagramHandle),
    instagramUrl: sanitizeSafeUrl(raw.instagramUrl, 300, d.instagramUrl),
  };
}

function sanitizeCategory(raw: Partial<Category>, fallbackOrder: number): Category {
  return {
    id: sanitizeId(raw.id, 'cat'),
    name: clampStr(raw.name, 80, 'Sin nombre') || 'Sin nombre',
    order: Math.max(0, Math.min(1000, Math.round(Number(raw.order ?? fallbackOrder) || 0))),
  };
}

function sanitizeDish(raw: Partial<Dish>, validCategoryIds: Set<string>, fallbackCatId: string): Dish {
  const candidateCat = sanitizeId(raw.categoryId, 'cat');
  const ingredients = Array.isArray(raw.ingredients)
    ? raw.ingredients
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .slice(0, 20)
        .map((x) => x.trim().slice(0, 60))
    : undefined;
  return {
    id: sanitizeId(raw.id, 'dish'),
    categoryId: validCategoryIds.has(candidateCat) ? candidateCat : fallbackCatId,
    name: clampStr(raw.name, 120, 'Plato sin nombre') || 'Plato sin nombre',
    description: clampStr(raw.description, 400, ''),
    ...(ingredients ? { ingredients } : {}),
    price: Math.max(0, Math.min(1000000, Math.round(Number(raw.price) || 0))),
    image: sanitizeDishImage(raw.image),
    featured: Boolean(raw.featured),
    outOfStock: Boolean(raw.outOfStock),
  };
}

function sanitizeReview(raw: Partial<Review>): Review {
  return {
    id: sanitizeId(raw.id, 'rev'),
    author: clampStr(raw.author, 100, 'Cliente verificado') || 'Cliente verificado',
    origin: clampStr(raw.origin, 100, ''),
    rating: Math.max(1, Math.min(5, Number(raw.rating) || 5)),
    quote: clampStr(raw.quote, 600, 'Excelente atención y parrilla.') || 'Excelente atención y parrilla.',
    ordered: clampStr(raw.ordered, 150, ''),
  };
}

// --- Persistent Server Store ---
function loadDatabase(): StoredDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoredDatabase>;
      if (parsed.data && Array.isArray(parsed.data.categories) && Array.isArray(parsed.data.dishes)) {
        return {
          data: {
            config: sanitizeConfig(parsed.data.config || {}),
            categories:
              parsed.data.categories.length > 0
                ? parsed.data.categories.map((c, idx) => sanitizeCategory(c, idx))
                : DEFAULT_APP_DATA.categories,
            dishes: parsed.data.dishes,
            reviews: Array.isArray(parsed.data.reviews)
              ? parsed.data.reviews
              : DEFAULT_APP_DATA.reviews,
          },
          adminPasscodeHash:
            typeof parsed.adminPasscodeHash === 'string' ? parsed.adminPasscodeHash : null,
          tokenVersion: typeof parsed.tokenVersion === 'number' ? parsed.tokenVersion : 1,
        };
      }
    }
  } catch (err) {
    console.error('Failed to load DB file, initializing defaults:', err);
  }

  const initial: StoredDatabase = {
    data: structuredClone(DEFAULT_APP_DATA),
    adminPasscodeHash: null,
    tokenVersion: 1,
  };
  saveDatabase(initial);
  return initial;
}

function saveDatabase(state: StoredDatabase) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp.${process.pid}`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

// --- In-memory Rate Limiting for Login ---
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

function clearRateLimit(ip: string) {
  loginAttempts.delete(ip);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const store = loadDatabase();
  const sseClients = new Set<Response>();

  const getEnvPasscode = () => (process.env.ADMIN_PASSCODE || '').trim();
  const isPasscodeConfigured = () => Boolean(getEnvPasscode() || store.adminPasscodeHash);

  const verifyCurrentPasscode = (candidate: string): boolean => {
    const envCode = getEnvPasscode();
    if (envCode) {
      return verifyEnvPasscode(candidate, envCode);
    }
    if (!store.adminPasscodeHash) return false;
    return verifyScryptHash(candidate, store.adminPasscodeHash);
  };

  const broadcastData = () => {
    const payload = `data: ${JSON.stringify({ type: 'data_updated', data: store.data })}\n\n`;
    sseClients.forEach((res) => {
      try {
        res.write(payload);
      } catch {
        sseClients.delete(res);
      }
    });
  };

  const requireAdminAuth = (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match || !verifySessionToken(match[1], store.tokenVersion)) {
      res.status(401).json({ error: 'Sesión inválida o expirada. Ingresá tu contraseña.' });
      return;
    }
    next();
  };

  // --- PUBLIC DATA & REAL-TIME SSE ---
  app.get('/api/data', (_req, res) => {
    res.json(store.data);
  });

  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.write(`data: ${JSON.stringify({ type: 'connected', data: store.data })}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // --- SINGLE-ADMIN PASSWORD AUTH (NO EMAIL, NO SIGNUP ONCE CLAIMED) ---
  app.get('/api/admin/status', (_req, res) => {
    res.json({
      configured: isPasscodeConfigured(),
      envManaged: Boolean(getEnvPasscode()),
    });
  });

  // One-time initial password setup (permanently locks itself once claimed or when ADMIN_PASSCODE is set)
  app.post('/api/admin/setup', (req, res) => {
    if (isPasscodeConfigured()) {
      res.status(409).json({
        error: 'La contraseña única de administrador ya fue configurada.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 4 || password.length > 128) {
      res.status(400).json({ error: 'La contraseña debe tener entre 4 y 128 caracteres.' });
      return;
    }
    store.adminPasscodeHash = hashPasscode(password);
    store.tokenVersion += 1;
    saveDatabase(store);
    const token = signSessionToken(store.tokenVersion);
    res.status(201).json({ token, envManaged: false });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Demasiados intentos. Esperá unos minutos y probá de nuevo.' });
      return;
    }
    if (!isPasscodeConfigured()) {
      res.status(400).json({ error: 'Todavía no se configuró la contraseña inicial.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyCurrentPasscode(password)) {
      res.status(401).json({ error: 'Contraseña incorrecta.' });
      return;
    }
    clearRateLimit(ip);
    const token = signSessionToken(store.tokenVersion);
    res.json({ token, envManaged: Boolean(getEnvPasscode()) });
  });

  app.post('/api/admin/change-password', requireAdminAuth, (req, res) => {
    if (getEnvPasscode()) {
      res.status(400).json({
        error: 'La contraseña está gestionada por la variable de entorno ADMIN_PASSCODE del servidor.',
      });
      return;
    }
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!verifyCurrentPasscode(currentPassword)) {
      res.status(401).json({ error: 'La contraseña actual es incorrecta.' });
      return;
    }
    if (newPassword.length < 4 || newPassword.length > 128) {
      res.status(400).json({ error: 'La nueva contraseña debe tener entre 4 y 128 caracteres.' });
      return;
    }

    store.adminPasscodeHash = hashPasscode(newPassword);
    store.tokenVersion += 1;
    saveDatabase(store);
    const token = signSessionToken(store.tokenVersion);
    res.json({ ok: true, token });
  });

  // --- PROTECTED ADMIN CRUD ROUTES (SYNC ACROSS ALL DEVICES) ---
  app.put('/api/admin/config', requireAdminAuth, (req, res) => {
    store.data.config = sanitizeConfig(req.body || {});
    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  app.put('/api/admin/dishes/:id', requireAdminAuth, (req, res) => {
    const validCatIds = new Set(store.data.categories.map((c) => c.id));
    const fallbackCat = store.data.categories[0]?.id || 'cat-brasero';
    const clean = sanitizeDish({ ...(req.body || {}), id: req.params.id }, validCatIds, fallbackCat);

    const exists = store.data.dishes.some((d) => d.id === clean.id);
    store.data.dishes = exists
      ? store.data.dishes.map((d) => (d.id === clean.id ? clean : d))
      : [clean, ...store.data.dishes];

    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  app.delete('/api/admin/dishes/:id', requireAdminAuth, (req, res) => {
    const id = sanitizeId(req.params.id, 'dish');
    store.data.dishes = store.data.dishes.filter((d) => d.id !== id);
    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  app.put('/api/admin/categories/:id', requireAdminAuth, (req, res) => {
    const existingIdx = store.data.categories.findIndex((c) => c.id === req.params.id);
    const clean = sanitizeCategory(
      { ...(req.body || {}), id: req.params.id },
      existingIdx >= 0 ? existingIdx : store.data.categories.length
    );

    if (existingIdx >= 0) {
      store.data.categories = store.data.categories.map((c) => (c.id === clean.id ? clean : c));
    } else {
      store.data.categories = [...store.data.categories, clean];
    }
    store.data.categories.sort((a, b) => a.order - b.order);

    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  app.put('/api/admin/categories-order', requireAdminAuth, (req, res) => {
    const incoming = Array.isArray(req.body?.categories) ? (req.body.categories as Category[]) : null;
    if (!incoming || incoming.length === 0) {
      res.status(400).json({ error: 'Lista de categorías inválida.' });
      return;
    }
    store.data.categories = incoming.map((c, idx) => sanitizeCategory({ ...c, order: idx }, idx));
    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  app.delete('/api/admin/categories/:id', requireAdminAuth, (req, res) => {
    if (store.data.categories.length <= 1) {
      res.status(400).json({ error: 'Debe quedar al menos una categoría activa.' });
      return;
    }
    const id = sanitizeId(req.params.id, 'cat');
    const remaining = store.data.categories
      .filter((c) => c.id !== id)
      .map((c, idx) => ({ ...c, order: idx }));
    const fallbackId = remaining[0].id;

    store.data.categories = remaining;
    store.data.dishes = store.data.dishes.map((d) =>
      d.categoryId === id ? { ...d, categoryId: fallbackId } : d
    );

    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  app.put('/api/admin/reviews/:id', requireAdminAuth, (req, res) => {
    const clean = sanitizeReview({ ...(req.body || {}), id: req.params.id });
    const exists = store.data.reviews.some((r) => r.id === clean.id);
    store.data.reviews = exists
      ? store.data.reviews.map((r) => (r.id === clean.id ? clean : r))
      : [clean, ...store.data.reviews];

    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  app.delete('/api/admin/reviews/:id', requireAdminAuth, (req, res) => {
    const id = sanitizeId(req.params.id, 'rev');
    store.data.reviews = store.data.reviews.filter((r) => r.id !== id);
    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  app.put('/api/admin/replace-all', requireAdminAuth, (req, res) => {
    const body = (req.body || {}) as Partial<AppData>;
    const rawCats =
      Array.isArray(body.categories) && body.categories.length > 0
        ? body.categories
        : DEFAULT_APP_DATA.categories;
    const cleanCats = rawCats.map((c, idx) => sanitizeCategory({ ...c, order: idx }, idx));
    const validCatIds = new Set(cleanCats.map((c) => c.id));
    const fallbackCat = cleanCats[0].id;

    const rawDishes = Array.isArray(body.dishes) ? body.dishes : DEFAULT_APP_DATA.dishes;
    const rawReviews = Array.isArray(body.reviews) ? body.reviews : DEFAULT_APP_DATA.reviews;

    store.data = {
      config: sanitizeConfig(body.config || {}),
      categories: cleanCats,
      dishes: rawDishes.map((d) => sanitizeDish(d, validCatIds, fallbackCat)),
      reviews: rawReviews.map((r) => sanitizeReview(r)),
    };

    saveDatabase(store);
    broadcastData();
    res.json(store.data);
  });

  // --- VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD) ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
