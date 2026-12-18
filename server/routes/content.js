import express from 'express';
import { getPool, logAudit } from '../db.js';
import { DEFAULT_SITE_CONTENT } from '../defaultContent.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { hashIp, requireCsrfCheck } from '../security.js';

const router = express.Router();
const PUBLIC_SECTIONS = new Set(['header', 'hero', 'about', 'ministries', 'contact', 'seo']);

function sanitizeValue(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') return val.trim().slice(0, 8000);
  if (Array.isArray(val)) return val.slice(0, 20).map(sanitizeValue);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (/^[a-zA-Z0-9_]{1,40}$/.test(k)) {
        out[k] = sanitizeValue(v);
      }
    }
    return out;
  }
  return '';
}

export async function getSiteSettings() {
  const defaults = DEFAULT_SITE_CONTENT.settings;
  try {
    const db = getPool();
    const [rows] = await db.execute(
      "SELECT content_json FROM site_content WHERE section_key = 'settings' LIMIT 1"
    );
    if (!rows.length) return defaults;
    return { ...defaults, ...JSON.parse(rows[0].content_json) };
  } catch {
    return defaults;
  }
}

export async function getPublicContent() {
  const merged = {
    header: structuredClone(DEFAULT_SITE_CONTENT.header),
    hero: structuredClone(DEFAULT_SITE_CONTENT.hero),
    about: structuredClone(DEFAULT_SITE_CONTENT.about),
    ministries: structuredClone(DEFAULT_SITE_CONTENT.ministries),
    contact: structuredClone(DEFAULT_SITE_CONTENT.contact),
    seo: structuredClone(DEFAULT_SITE_CONTENT.seo),
    settings: {
      contactFormEnabled: DEFAULT_SITE_CONTENT.settings.contactFormEnabled,
      disabledNotice: DEFAULT_SITE_CONTENT.settings.disabledNotice,
      defaultTheme: DEFAULT_SITE_CONTENT.settings.defaultTheme,
      allowThemeToggle: DEFAULT_SITE_CONTENT.settings.allowThemeToggle,
    },
  };

  try {
    const db = getPool();
    const [rows] = await db.execute('SELECT section_key, content_json FROM site_content');
    for (const row of rows) {
      if (PUBLIC_SECTIONS.has(row.section_key)) {
        try {
          const parsed = JSON.parse(row.content_json);
          merged[row.section_key] = { ...merged[row.section_key], ...parsed };
        } catch {
          // keep default
        }
      } else if (row.section_key === 'settings') {
        try {
          const parsed = JSON.parse(row.content_json);
          merged.settings = {
            contactFormEnabled: Boolean(parsed.contactFormEnabled ?? true),
            disabledNotice:
              parsed.disabledNotice || DEFAULT_SITE_CONTENT.settings.disabledNotice,
            defaultTheme: parsed.defaultTheme === 'dark' ? 'dark' : 'light',
            allowThemeToggle: parsed.allowThemeToggle !== false,
          };
        } catch {
          // keep default
        }
      }
    }
  } catch {
    // Fallback to DEFAULT_SITE_CONTENT when DB is offline
  }
  return merged;
}

router.get('/content', async (_req, res) => {
  const merged = await getPublicContent();
  return res.json({ content: merged });
});

router.get('/admin/settings', requireAdmin, async (_req, res) => {
  const s = await getSiteSettings();
  return res.json({
    settings: {
      contactFormEnabled: Boolean(s.contactFormEnabled),
      disabledNotice: s.disabledNotice || '',
      defaultTheme: s.defaultTheme === 'dark' ? 'dark' : 'light',
      allowThemeToggle: s.allowThemeToggle !== false,
      smtpHost: s.smtpHost || '',
      smtpPort: Number(s.smtpPort || 587),
      smtpUser: s.smtpUser || '',
      smtpFrom: s.smtpFrom || '',
      notificationEmail: s.notificationEmail || '',
      hasSmtpPass: Boolean(s.smtpPass),
    },
  });
});

router.put('/admin/settings', requireAdmin, requireCsrfCheck, async (req, res) => {
  try {
    const current = await getSiteSettings();
    const body = req.body || {};
    const updated = {
      contactFormEnabled: Boolean(body.contactFormEnabled ?? current.contactFormEnabled),
      disabledNotice: String(body.disabledNotice ?? current.disabledNotice ?? '').trim().slice(0, 500),
      defaultTheme: body.defaultTheme === 'dark' ? 'dark' : 'light',
      allowThemeToggle: Boolean(body.allowThemeToggle ?? current.allowThemeToggle ?? true),
      smtpHost: String(body.smtpHost ?? current.smtpHost ?? '').trim().slice(0, 191),
      smtpPort: Math.min(Math.max(Number(body.smtpPort || current.smtpPort || 587), 1), 65535),
      smtpUser: String(body.smtpUser ?? current.smtpUser ?? '').trim().slice(0, 191),
      smtpPass:
        typeof body.smtpPass === 'string' && body.smtpPass.trim()
          ? body.smtpPass.trim().slice(0, 255)
          : current.smtpPass || '',
      smtpFrom: String(body.smtpFrom ?? current.smtpFrom ?? '').trim().slice(0, 191),
      notificationEmail: String(body.notificationEmail ?? current.notificationEmail ?? '').trim().slice(0, 191),
    };

    const db = getPool();
    await db.execute(
      `INSERT INTO site_content (section_key, content_json)
       VALUES ('settings', ?)
       ON DUPLICATE KEY UPDATE content_json = VALUES(content_json)`,
      [JSON.stringify(updated)]
    );
    await logAudit(req.admin.id, 'SETTINGS_UPDATED', 'site_content', 'settings', hashIp(req.ip));
    return res.json({ ok: true });
  } catch (err) {
    console.error('[SettingsUpdate]', err.message);
    return res.status(500).json({ error: 'Failed to update settings.' });
  }
});

router.put('/admin/content/:section', requireAdmin, requireCsrfCheck, async (req, res) => {
  const section = String(req.params.section || '').trim();
  if (!PUBLIC_SECTIONS.has(section)) {
    return res.status(400).json({ error: 'Invalid content section.' });
  }

  try {
    const clean = sanitizeValue(req.body?.data || {});
    const merged = { ...DEFAULT_SITE_CONTENT[section], ...clean };
    const db = getPool();
    await db.execute(
      `INSERT INTO site_content (section_key, content_json)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE content_json = VALUES(content_json)`,
      [section, JSON.stringify(merged)]
    );
    await logAudit(req.admin.id, 'CONTENT_UPDATED', 'site_content', section, hashIp(req.ip));
    return res.json({ ok: true, section, data: merged });
  } catch (err) {
    console.error('[ContentUpdate]', err.message);
    return res.status(500).json({ error: 'Failed to update site content.' });
  }
});

export default router;
