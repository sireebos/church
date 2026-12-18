import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';

import { initDatabase, getPool } from './db.js';
import { createHelmetMiddleware, apiLimiter, getSessionSecret } from './security.js';
import authRoutes from './routes/auth.js';
import postsRoutes from './routes/posts.js';
import messagesRoutes from './routes/messages.js';
import uploadRoutes from './routes/upload.js';
import contentRoutes from './routes/content.js';
import eventsRoutes from './routes/events.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');

const PORT = Number(process.env.PORT || 4010);
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(createHelmetMiddleware());
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  '/api',
  cors((req, callback) => {
    const origin = req.header('Origin');
    const sameOrigin = `${req.protocol}://${req.get('host')}`;
    if (!origin || origin === sameOrigin || allowedOrigins.includes(origin)) {
      return callback(null, { origin: true, credentials: true });
    }
    return callback(new Error('Origin not allowed by CORS'));
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '250kb' }));
app.use(express.urlencoded({ extended: false, limit: '250kb' }));

app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    index: false,
    maxAge: '7d',
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'grace-harbor-church-api', env: process.env.NODE_ENV || 'development' });
});

app.get('/sitemap.xml', async (req, res) => {
  const baseUrl = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const staticPages = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/about', priority: '0.9', changefreq: 'monthly' },
    { path: '/ministries', priority: '0.9', changefreq: 'monthly' },
    { path: '/sermons', priority: '0.9', changefreq: 'daily' },
    { path: '/contact', priority: '0.8', changefreq: 'monthly' },
  ];

  let postEntries = [];
  try {
    const db = getPool();
    const [rows] = await db.execute(
      "SELECT slug, updated_at, published_at FROM posts WHERE status = 'published' ORDER BY COALESCE(published_at, created_at) DESC"
    );
    postEntries = rows.map((r) => ({
      path: `/sermons/${r.slug}`,
      lastmod: new Date(r.updated_at || r.published_at || Date.now()).toISOString().split('T')[0],
      priority: '0.8',
      changefreq: 'monthly',
    }));
  } catch {
    // fallback to static URLs if DB unavailable
  }

  const urls = [...staticPages, ...postEntries]
    .map(
      (u) => `  <url>
    <loc>${baseUrl}${u.path}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  return res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`);
});

app.use('/api', (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});
app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api', contentRoutes);
app.use('/api', messagesRoutes);
app.use('/api', eventsRoutes);

if (IS_PROD) {
  app.use(express.static(DIST_DIR, { maxAge: '7d', index: false }));
  app.use(express.static(PUBLIC_DIR, { maxAge: '7d', index: false }));
  app.get('*', async (_req, res) => {
    try {
      await fs.access(path.join(DIST_DIR, 'index.html'));
      return res.sendFile(path.join(DIST_DIR, 'index.html'));
    } catch {
      return res.status(404).send('Frontend build not found. Run npm run build first.');
    }
  });
}

app.use((err, _req, res, _next) => {
  console.error('[ServerError]', err.message);
  res.status(err.status || 500).json({
    error: IS_PROD ? 'An unexpected server error occurred.' : err.message,
  });
});

async function start() {
  getSessionSecret();
  try {
    await initDatabase();
    console.log('[DB] MySQL connected and schema verified.');
  } catch (err) {
    console.warn('[DB] MySQL not connected:', err.message);
    console.warn('[DB] Running with in-memory/default dummy content fallback for local preview.');
    if (IS_PROD) process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`[API] The Heroes Faith Gospel Church Inc server running on http://localhost:${PORT}`);
  });
}

start();
