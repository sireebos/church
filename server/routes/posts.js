import express from 'express';
import { getPool, logAudit } from '../db.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { hashIp, requireCsrfCheck, sanitizeSlug } from '../security.js';
import { INITIAL_POSTS } from '../seedData.js';

const router = express.Router();

const ALLOWED_CATEGORIES = new Set([
  'Sermon Notes',
  'Devotional',
  'Church News',
  'Events',
  'Missions',
]);

function normalizePostPayload(body) {
  const title = String(body?.title || '').trim().slice(0, 255);
  const excerpt = String(body?.excerpt || '').trim().slice(0, 1000);
  const content = String(body?.content || '').trim().slice(0, 100000);
  const category = ALLOWED_CATEGORIES.has(body?.category) ? body.category : 'Sermon Notes';
  const coverImage = body?.cover_image ? String(body.cover_image).trim().slice(0, 512) : null;
  const authorName = String(body?.author_name || 'Pastor Daniel Whitfield').trim().slice(0, 120);
  const status = body?.status === 'draft' ? 'draft' : 'published';
  const featured = body?.featured ? 1 : 0;
  const slug = sanitizeSlug(body?.slug || title);
  const seoTitle = body?.seo_title ? String(body.seo_title).trim().slice(0, 255) : null;
  const seoDescription = body?.seo_description ? String(body.seo_description).trim().slice(0, 500) : null;
  const seoKeywords = body?.seo_keywords ? String(body.seo_keywords).trim().slice(0, 255) : null;

  return {
    title,
    slug,
    excerpt,
    content,
    category,
    cover_image: coverImage,
    author_name: authorName,
    status,
    featured,
    seo_title: seoTitle,
    seo_description: seoDescription,
    seo_keywords: seoKeywords,
  };
}

// PUBLIC: GET /api/posts
router.get('/', async (req, res) => {
  const category = req.query.category ? String(req.query.category).trim() : '';
  const search = req.query.search ? String(req.query.search).trim() : '';
  const limit = Math.min(Math.max(Number(req.query.limit || 50), 1), 100);

  try {
    const db = getPool();
    const conditions = ["status = 'published'"];
    const params = [];

    if (category && category !== 'All') {
      conditions.push('category = ?');
      params.push(category);
    }
    if (search) {
      conditions.push('(title LIKE ? OR excerpt LIKE ? OR content LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    const sql = `
      SELECT id, slug, title, excerpt, category, cover_image, author_name, featured, published_at, created_at
      FROM posts
      WHERE ${conditions.join(' AND ')}
      ORDER BY featured DESC, COALESCE(published_at, created_at) DESC
      LIMIT ?
    `;
    params.push(limit);

    const [rows] = await db.query(sql, params);
    return res.json({ posts: rows });
  } catch (err) {
    console.warn('[PostsList] Falling back to seed data:', err.message);
    let fallback = INITIAL_POSTS.filter((p) => p.status === 'published');
    if (category && category !== 'All') {
      fallback = fallback.filter((p) => p.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      fallback = fallback.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q)
      );
    }
    return res.json({
      posts: fallback.slice(0, limit).map((p, idx) => ({ id: idx + 1, ...p })),
      fallback: true,
    });
  }
});

// ADMIN: GET /api/posts/admin/all
router.get('/admin/all', requireAdmin, async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.execute(
      `SELECT id, slug, title, excerpt, content, category, cover_image, author_name,
              status, featured, seo_title, seo_description, seo_keywords, published_at, created_at, updated_at
       FROM posts
       ORDER BY created_at DESC`
    );
    return res.json({ posts: rows });
  } catch (err) {
    console.error('[AdminPostsList]', err.message);
    return res.status(500).json({ error: 'Unable to load posts.' });
  }
});

// PUBLIC: GET /api/posts/:slug
router.get('/:slug', async (req, res) => {
  const slug = sanitizeSlug(req.params.slug);
  if (!slug) return res.status(400).json({ error: 'Invalid post identifier.' });

  try {
    const db = getPool();
    const [rows] = await db.execute(
      `SELECT id, slug, title, excerpt, content, category, cover_image, author_name,
              featured, seo_title, seo_description, seo_keywords, published_at, created_at
       FROM posts
       WHERE slug = ? AND status = 'published'
       LIMIT 1`,
      [slug]
    );
    if (!rows.length) return res.status(404).json({ error: 'Post not found.' });
    return res.json({ post: rows[0] });
  } catch (err) {
    console.warn('[PostDetail] Falling back to seed data:', err.message);
    const found = INITIAL_POSTS.find((p) => p.slug === slug && p.status === 'published');
    if (!found) return res.status(404).json({ error: 'Post not found.' });
    return res.json({ post: { id: 1, ...found }, fallback: true });
  }
});

// ADMIN: POST /api/posts/admin
router.post('/admin', requireAdmin, requireCsrfCheck, async (req, res) => {
  const p = normalizePostPayload(req.body);
  if (!p.title || !p.excerpt || !p.content || !p.slug) {
    return res.status(400).json({ error: 'Title, excerpt, and content are required.' });
  }

  try {
    const db = getPool();
    const publishedAt = p.status === 'published' ? new Date() : null;
    const [result] = await db.execute(
      `INSERT INTO posts (slug, title, excerpt, content, category, cover_image, author_name,
                          status, featured, seo_title, seo_description, seo_keywords, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.slug,
        p.title,
        p.excerpt,
        p.content,
        p.category,
        p.cover_image,
        p.author_name,
        p.status,
        p.featured,
        p.seo_title,
        p.seo_description,
        p.seo_keywords,
        publishedAt,
      ]
    );
    await logAudit(req.admin.id, 'POST_CREATED', 'post', result.insertId, hashIp(req.ip));
    return res.status(201).json({ id: result.insertId, slug: p.slug });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A post with this URL slug already exists.' });
    }
    console.error('[PostCreate]', err.message);
    return res.status(500).json({ error: 'Failed to create post.' });
  }
});

// ADMIN: PUT /api/posts/admin/:id
router.put('/admin/:id', requireAdmin, requireCsrfCheck, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid post ID.' });
  }
  const p = normalizePostPayload(req.body);
  if (!p.title || !p.excerpt || !p.content || !p.slug) {
    return res.status(400).json({ error: 'Title, excerpt, and content are required.' });
  }

  try {
    const db = getPool();
    const [existing] = await db.execute('SELECT published_at FROM posts WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Post not found.' });

    const publishedAt =
      p.status === 'published' ? existing[0].published_at || new Date() : existing[0].published_at;

    await db.execute(
      `UPDATE posts
       SET slug = ?, title = ?, excerpt = ?, content = ?, category = ?, cover_image = ?,
           author_name = ?, status = ?, featured = ?, seo_title = ?, seo_description = ?,
           seo_keywords = ?, published_at = ?
       WHERE id = ?`,
      [
        p.slug,
        p.title,
        p.excerpt,
        p.content,
        p.category,
        p.cover_image,
        p.author_name,
        p.status,
        p.featured,
        p.seo_title,
        p.seo_description,
        p.seo_keywords,
        publishedAt,
        id,
      ]
    );
    await logAudit(req.admin.id, 'POST_UPDATED', 'post', id, hashIp(req.ip));
    return res.json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'A post with this URL slug already exists.' });
    }
    console.error('[PostUpdate]', err.message);
    return res.status(500).json({ error: 'Failed to update post.' });
  }
});

// ADMIN: DELETE /api/posts/admin/:id
router.delete('/admin/:id', requireAdmin, requireCsrfCheck, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid post ID.' });
  }
  try {
    const db = getPool();
    const [result] = await db.execute('DELETE FROM posts WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Post not found.' });
    await logAudit(req.admin.id, 'POST_DELETED', 'post', id, hashIp(req.ip));
    return res.json({ ok: true });
  } catch (err) {
    console.error('[PostDelete]', err.message);
    return res.status(500).json({ error: 'Failed to delete post.' });
  }
});

export default router;
