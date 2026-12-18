import express from 'express';
import { getPool, logAudit } from '../db.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { contactLimiter, hashIp, isValidEmail, requireCsrfCheck, sanitizeSlug } from '../security.js';
import { INITIAL_EVENTS } from '../seedData.js';

const router = express.Router();

// PUBLIC: GET /api/events
router.get('/events', async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.execute(`
      SELECT e.*, COALESCE(SUM(r.guests), 0) AS rsvp_count
      FROM events e
      LEFT JOIN event_rsvps r ON r.event_id = e.id
      WHERE e.status = 'active'
      GROUP BY e.id
      ORDER BY e.event_date ASC
    `);
    return res.json({ events: rows });
  } catch (err) {
    console.warn('[EventsList] Falling back to seed events:', err.message);
    return res.json({
      events: INITIAL_EVENTS.map((ev, idx) => ({ id: idx + 1, ...ev, rsvp_count: 12 + idx * 5 })),
      fallback: true,
    });
  }
});

// PUBLIC: POST /api/events/:id/rsvp
router.post('/events/:id/rsvp', contactLimiter, requireCsrfCheck, async (req, res) => {
  const eventId = Number(req.params.id);
  const name = String(req.body?.name || '').trim().slice(0, 120);
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 191);
  const guests = Math.min(Math.max(Number(req.body?.guests || 1), 1), 10);
  const notes = String(req.body?.notes || '').trim().slice(0, 500) || null;

  if (!Number.isInteger(eventId) || eventId <= 0 || !name || !isValidEmail(email)) {
    return res.status(400).json({ error: 'Valid name and email are required to RSVP.' });
  }

  try {
    const db = getPool();
    const [evRows] = await db.execute(
      `SELECT e.id, e.title, e.capacity, COALESCE(SUM(r.guests), 0) AS current_guests
       FROM events e
       LEFT JOIN event_rsvps r ON r.event_id = e.id
       WHERE e.id = ? AND e.status = 'active'
       GROUP BY e.id`,
      [eventId]
    );
    if (!evRows.length) return res.status(404).json({ error: 'Event not found.' });

    const ev = evRows[0];
    if (Number(ev.current_guests) + guests > Number(ev.capacity)) {
      return res.status(409).json({ error: 'Sorry, this event has reached capacity.' });
    }

    await db.execute(
      'INSERT INTO event_rsvps (event_id, name, email, guests, notes) VALUES (?, ?, ?, ?, ?)',
      [eventId, name, email, guests, notes]
    );

    return res.status(201).json({
      ok: true,
      message: `You're registered for "${ev.title}" (${guests} ${guests === 1 ? 'seat' : 'seats'}). We look forward to seeing you!`,
    });
  } catch (err) {
    console.error('[EventRSVP]', err.message);
    return res.status(500).json({ error: 'Unable to complete RSVP right now.' });
  }
});

// ADMIN: GET /api/admin/events
router.get('/admin/events', requireAdmin, async (_req, res) => {
  try {
    const db = getPool();
    const [events] = await db.execute(`
      SELECT e.*, COALESCE(SUM(r.guests), 0) AS rsvp_count
      FROM events e
      LEFT JOIN event_rsvps r ON r.event_id = e.id
      GROUP BY e.id
      ORDER BY e.event_date ASC
    `);
    const [rsvps] = await db.execute(`
      SELECT r.*, e.title AS event_title
      FROM event_rsvps r
      JOIN events e ON e.id = r.event_id
      ORDER BY r.created_at DESC
      LIMIT 100
    `);
    return res.json({ events, rsvps });
  } catch (err) {
    console.error('[AdminEvents]', err.message);
    return res.status(500).json({ error: 'Failed to load events.' });
  }
});

// ADMIN: POST /api/admin/events
router.post('/admin/events', requireAdmin, requireCsrfCheck, async (req, res) => {
  const title = String(req.body?.title || '').trim().slice(0, 255);
  const description = String(req.body?.description || '').trim().slice(0, 2000);
  const eventDate = String(req.body?.event_date || '').trim();
  const location = String(req.body?.location || '').trim().slice(0, 255);
  const category = String(req.body?.category || 'Community').trim().slice(0, 80);
  const capacity = Math.min(Math.max(Number(req.body?.capacity || 100), 1), 5000);
  const image = String(req.body?.image || '/images/sanctuary-hero.jpg').trim().slice(0, 512);
  const slug = sanitizeSlug(`${title}-${Date.now().toString(36)}`);

  if (!title || !description || !eventDate || !location) {
    return res.status(400).json({ error: 'Title, date, location, and description are required.' });
  }

  try {
    const db = getPool();
    const formattedDate = eventDate.replace('T', ' ').slice(0, 19);
    const [result] = await db.execute(
      `INSERT INTO events (slug, title, description, event_date, location, category, capacity, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [slug, title, description, formattedDate, location, category, capacity, image]
    );
    await logAudit(req.admin.id, 'EVENT_CREATED', 'event', result.insertId, hashIp(req.ip));
    return res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error('[EventCreate]', err.message);
    return res.status(500).json({ error: 'Failed to create event.' });
  }
});

// ADMIN: DELETE /api/admin/events/:id
router.delete('/admin/events/:id', requireAdmin, requireCsrfCheck, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid event ID.' });
  try {
    const db = getPool();
    await db.execute('DELETE FROM events WHERE id = ?', [id]);
    await logAudit(req.admin.id, 'EVENT_DELETED', 'event', id, hashIp(req.ip));
    return res.json({ ok: true });
  } catch (err) {
    console.error('[EventDelete]', err.message);
    return res.status(500).json({ error: 'Failed to delete event.' });
  }
});

export default router;
