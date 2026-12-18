import express from 'express';
import nodemailer from 'nodemailer';
import { getPool, logAudit } from '../db.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { contactLimiter, hashIp, isValidEmail, requireCsrfCheck } from '../security.js';
import { getSiteSettings } from './content.js';

const router = express.Router();

// PUBLIC: POST /api/contact
router.post('/contact', contactLimiter, requireCsrfCheck, async (req, res) => {
  if (req.body?.website) {
    return res.json({ ok: true, message: 'Thank you for reaching out.' });
  }

  const settings = await getSiteSettings();
  if (!settings.contactFormEnabled) {
    return res.status(503).json({
      error: settings.disabledNotice || 'Contact form is currently unavailable.',
    });
  }

  const name = String(req.body?.name || '').trim().slice(0, 120);
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 191);
  const organization = String(req.body?.organization || '').trim().slice(0, 160) || null;
  const subject = String(req.body?.subject || '').trim().slice(0, 180);
  const message = String(req.body?.message || '').trim().slice(0, 5000);

  if (!name || !isValidEmail(email) || !subject || message.length < 10) {
    return res.status(400).json({
      error: 'Please provide your name, a valid email, a subject, and a message (at least 10 characters).',
    });
  }

  try {
    const db = getPool();
    const ipHash = hashIp(req.ip);
    const [result] = await db.execute(
      `INSERT INTO messages (name, email, organization, subject, message, status, ip_hash)
       VALUES (?, ?, ?, ?, ?, 'unread', ?)`,
      [name, email, organization, subject, message, ipHash]
    );

    if (settings.smtpHost && settings.smtpUser && settings.smtpPass && settings.notificationEmail) {
      try {
        const transporter = nodemailer.createTransport({
          host: settings.smtpHost,
          port: Number(settings.smtpPort || 587),
          secure: Number(settings.smtpPort) === 465,
          auth: { user: settings.smtpUser, pass: settings.smtpPass },
        });
        await transporter.sendMail({
          from: settings.smtpFrom || settings.smtpUser,
          to: settings.notificationEmail,
          replyTo: email,
          subject: `[The Heroes Faith Gospel Church Inc] ${subject}`,
          text: `From: ${name} (${email})\nMinistry / Topic: ${organization || 'General'}\n\n${message}`,
        });
      } catch (mailErr) {
        console.warn('[ContactEmail]', mailErr.message);
      }
    }

    return res.status(201).json({
      ok: true,
      id: result.insertId,
      message: 'Thank you! Your message or prayer request has been received by our pastoral team.',
    });
  } catch (err) {
    console.error('[ContactSubmit]', err.message);
    return res.status(500).json({ error: 'Unable to save your message right now. Please try again later.' });
  }
});

// ADMIN: GET /api/admin/messages
router.get('/admin/messages', requireAdmin, async (_req, res) => {
  try {
    const db = getPool();
    const [rows] = await db.execute(
      `SELECT id, name, email, organization, subject, message, status, created_at
       FROM messages
       ORDER BY FIELD(status, 'unread', 'read', 'archived'), created_at DESC`
    );
    return res.json({ messages: rows });
  } catch (err) {
    console.error('[AdminMessages]', err.message);
    return res.status(500).json({ error: 'Failed to load messages.' });
  }
});

// ADMIN: PATCH /api/admin/messages/:id
router.patch('/admin/messages/:id', requireAdmin, requireCsrfCheck, async (req, res) => {
  const id = Number(req.params.id);
  const status = ['unread', 'read', 'archived'].includes(req.body?.status) ? req.body.status : null;
  if (!Number.isInteger(id) || id <= 0 || !status) {
    return res.status(400).json({ error: 'Invalid message ID or status.' });
  }
  try {
    const db = getPool();
    await db.execute('UPDATE messages SET status = ? WHERE id = ?', [status, id]);
    await logAudit(req.admin.id, `MESSAGE_${status.toUpperCase()}`, 'message', id, hashIp(req.ip));
    return res.json({ ok: true });
  } catch (err) {
    console.error('[AdminMessageUpdate]', err.message);
    return res.status(500).json({ error: 'Failed to update message.' });
  }
});

// ADMIN: DELETE /api/admin/messages/:id
router.delete('/admin/messages/:id', requireAdmin, requireCsrfCheck, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid message ID.' });
  }
  try {
    const db = getPool();
    await db.execute('DELETE FROM messages WHERE id = ?', [id]);
    await logAudit(req.admin.id, 'MESSAGE_DELETED', 'message', id, hashIp(req.ip));
    return res.json({ ok: true });
  } catch (err) {
    console.error('[AdminMessageDelete]', err.message);
    return res.status(500).json({ error: 'Failed to delete message.' });
  }
});

// ADMIN: GET /api/admin/stats
router.get('/admin/stats', requireAdmin, async (_req, res) => {
  try {
    const db = getPool();
    const [[postStats]] = await db.execute(
      `SELECT COUNT(*) AS totalPosts,
              SUM(status = 'published') AS publishedPosts,
              SUM(status = 'draft') AS draftPosts
       FROM posts`
    );
    const [[msgStats]] = await db.execute(
      `SELECT COUNT(*) AS totalMessages,
              SUM(status = 'unread') AS unreadMessages
       FROM messages`
    );
    const [auditRows] = await db.execute(
      `SELECT a.id, a.action, a.target_type, a.target_id, a.created_at, ad.email AS admin_email
       FROM audit_logs a
       LEFT JOIN admins ad ON ad.id = a.admin_id
       ORDER BY a.created_at DESC
       LIMIT 25`
    );
    return res.json({
      stats: {
        totalPosts: Number(postStats.totalPosts || 0),
        publishedPosts: Number(postStats.publishedPosts || 0),
        draftPosts: Number(postStats.draftPosts || 0),
        totalMessages: Number(msgStats.totalMessages || 0),
        unreadMessages: Number(msgStats.unreadMessages || 0),
      },
      auditLogs: auditRows,
    });
  } catch (err) {
    console.error('[AdminStats]', err.message);
    return res.status(500).json({ error: 'Failed to load dashboard statistics.' });
  }
});

export default router;
