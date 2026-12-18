import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { logAudit } from '../db.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { detectImageExtension, hashIp, requireCsrfCheck } from '../security.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../public/uploads');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post('/', requireAdmin, requireCsrfCheck, upload.single('image'), async (req, res) => {
  if (!req.file || !req.file.buffer) {
    return res.status(400).json({ error: 'No image file provided.' });
  }

  const ext = detectImageExtension(req.file.buffer);
  if (!ext) {
    return res.status(400).json({ error: 'Invalid image file. Only JPEG, PNG, and WebP are allowed.' });
  }

  try {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const filename = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
    await fs.writeFile(path.join(UPLOADS_DIR, filename), req.file.buffer);
    await logAudit(req.admin.id, 'IMAGE_UPLOADED', 'upload', filename, hashIp(req.ip));
    return res.status(201).json({ url: `/uploads/${filename}` });
  } catch (err) {
    console.error('[Upload]', err.message);
    return res.status(500).json({ error: 'Failed to save uploaded image.' });
  }
});

export default router;
