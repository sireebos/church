import express from 'express';
import { getPool, logAudit } from '../db.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  authLimiter,
  clearSessionCookie,
  hashIp,
  hashPassword,
  isStrongPassword,
  isValidEmail,
  requireCsrfCheck,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../security.js';

const router = express.Router();

router.post('/login', authLimiter, requireCsrfCheck, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const ipHash = hashIp(req.ip);

  if (!isValidEmail(email) || !password || password.length > 128) {
    return res.status(400).json({ error: 'Valid email and password are required.' });
  }

  try {
    const db = getPool();
    const [rows] = await db.execute(
      'SELECT id, email, name, password_hash FROM admins WHERE email = ? LIMIT 1',
      [email]
    );

    if (!rows.length || !verifyPassword(password, rows[0].password_hash)) {
      await logAudit(null, 'LOGIN_FAILED', 'admin', email, ipHash);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const admin = rows[0];
    const token = signSessionToken({
      adminId: admin.id,
      email: admin.email,
      name: admin.name,
    });
    setSessionCookie(res, token);
    await logAudit(admin.id, 'LOGIN_SUCCESS', 'admin', admin.id, ipHash);

    return res.json({
      admin: { id: admin.id, email: admin.email, name: admin.name },
    });
  } catch (err) {
    console.error('[AuthLogin]', err.message);
    return res.status(500).json({ error: 'Authentication service unavailable. Ensure MySQL is running.' });
  }
});

router.post('/logout', requireCsrfCheck, async (req, res) => {
  clearSessionCookie(res);
  return res.json({ ok: true });
});

router.get('/me', requireAdmin, (req, res) => {
  return res.json({ admin: req.admin });
});

router.put('/password', requireAdmin, requireCsrfCheck, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  const ipHash = hashIp(req.ip);

  if (!currentPassword || !isStrongPassword(newPassword)) {
    return res.status(400).json({
      error: 'New password must be 10–128 characters and include uppercase, lowercase, and a number.',
    });
  }

  try {
    const db = getPool();
    const [rows] = await db.execute('SELECT password_hash FROM admins WHERE id = ? LIMIT 1', [req.admin.id]);
    if (!rows.length || !verifyPassword(currentPassword, rows[0].password_hash)) {
      await logAudit(req.admin.id, 'PASSWORD_CHANGE_FAILED', 'admin', req.admin.id, ipHash);
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    await db.execute('UPDATE admins SET password_hash = ? WHERE id = ?', [
      hashPassword(newPassword),
      req.admin.id,
    ]);
    await logAudit(req.admin.id, 'PASSWORD_CHANGED', 'admin', req.admin.id, ipHash);
    return res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('[PasswordUpdate]', err.message);
    return res.status(500).json({ error: 'Failed to update password.' });
  }
});

export default router;
