import mysql from 'mysql2/promise';
import { hashPassword } from './security.js';
import { INITIAL_EVENTS, INITIAL_POSTS } from './seedData.js';
import { DEFAULT_SITE_CONTENT } from './defaultContent.js';

let pool = null;

export function getPool() {
  if (!pool) {
    const useSsl = String(process.env.MYSQL_SSL || 'false').toLowerCase() === 'true';
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST || process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.MYSQL_PORT || process.env.DB_PORT || 3306),
      user: process.env.MYSQL_USER || process.env.DB_USERNAME || 'root',
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || 'grace_harbor_church',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: 'utf8mb4',
      allowPublicKeyRetrieval: !useSsl,
      ...(useSsl ? { ssl: { rejectUnauthorized: true } } : {}),
    });
  }
  return pool;
}

export async function initDatabase() {
  const useSsl = String(process.env.MYSQL_SSL || 'false').toLowerCase() === 'true';
  const dbName = process.env.MYSQL_DATABASE || process.env.DB_DATABASE || 'grace_harbor_church';
  try {
    const bootstrapConn = await mysql.createConnection({
      host: process.env.MYSQL_HOST || process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.MYSQL_PORT || process.env.DB_PORT || 3306),
      user: process.env.MYSQL_USER || process.env.DB_USERNAME || 'root',
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '',
      allowPublicKeyRetrieval: !useSsl,
      ...(useSsl ? { ssl: { rejectUnauthorized: true } } : {}),
    });
    await bootstrapConn.execute(
      `CREATE DATABASE IF NOT EXISTS \`${dbName.replace(/[^a-zA-Z0-9_]/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await bootstrapConn.end();
  } catch (bootstrapErr) {
    console.warn('[DB] Skipping auto-create database:', bootstrapErr.message);
  }

  const db = getPool();

  await db.execute(`
    CREATE TABLE IF NOT EXISTS admins (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      email VARCHAR(191) NOT NULL,
      name VARCHAR(120) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_admins_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS posts (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      slug VARCHAR(220) NOT NULL,
      title VARCHAR(255) NOT NULL,
      excerpt TEXT NOT NULL,
      content LONGTEXT NOT NULL,
      category VARCHAR(80) NOT NULL DEFAULT 'Sermon Notes',
      cover_image VARCHAR(512) DEFAULT NULL,
      author_name VARCHAR(120) NOT NULL DEFAULT 'Pastor Daniel Whitfield',
      status ENUM('draft', 'published') NOT NULL DEFAULT 'published',
      featured TINYINT(1) NOT NULL DEFAULT 0,
      seo_title VARCHAR(255) DEFAULT NULL,
      seo_description VARCHAR(500) DEFAULT NULL,
      seo_keywords VARCHAR(255) DEFAULT NULL,
      published_at DATETIME DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_posts_slug (slug),
      KEY idx_posts_status_pub (status, published_at),
      KEY idx_posts_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS messages (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(191) NOT NULL,
      organization VARCHAR(160) DEFAULT NULL,
      subject VARCHAR(180) NOT NULL,
      message TEXT NOT NULL,
      status ENUM('unread', 'read', 'archived') NOT NULL DEFAULT 'unread',
      ip_hash CHAR(64) DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_messages_status_created (status, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      admin_id INT UNSIGNED DEFAULT NULL,
      action VARCHAR(80) NOT NULL,
      target_type VARCHAR(60) DEFAULT NULL,
      target_id VARCHAR(64) DEFAULT NULL,
      ip_hash CHAR(64) DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_audit_admin_created (admin_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS site_content (
      section_key VARCHAR(64) NOT NULL,
      content_json LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (section_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [adminCount] = await db.execute('SELECT COUNT(*) AS cnt FROM admins');
  if (Number(adminCount[0].cnt) === 0) {
    const email = (process.env.ADMIN_EMAIL || 'admin@heroesfaithgospel.org').trim().toLowerCase();
    const name = (process.env.ADMIN_NAME || 'The Heroes Faith Gospel Church Inc Office').trim();
    const password = process.env.ADMIN_PASSWORD || 'GraceHarbor2026!';
    await db.execute('INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)', [
      email,
      name,
      hashPassword(password),
    ]);
    console.log(`[DB] Seeded initial admin account: ${email}`);
  }

  const [postCount] = await db.execute('SELECT COUNT(*) AS cnt FROM posts');
  if (Number(postCount[0].cnt) === 0) {
    for (const p of INITIAL_POSTS) {
      await db.execute(
        `INSERT INTO posts (slug, title, excerpt, content, category, cover_image, author_name, status, featured, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
          p.published_at,
        ]
      );
    }
    console.log(`[DB] Seeded ${INITIAL_POSTS.length} initial church posts.`);
  }

  for (const [key, value] of Object.entries(DEFAULT_SITE_CONTENT)) {
    await db.execute(
      'INSERT IGNORE INTO site_content (section_key, content_json) VALUES (?, ?)',
      [key, JSON.stringify(value)]
    );
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS events (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      slug VARCHAR(220) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      event_date DATETIME NOT NULL,
      location VARCHAR(255) NOT NULL,
      category VARCHAR(80) NOT NULL DEFAULT 'Community',
      capacity INT UNSIGNED NOT NULL DEFAULT 100,
      image VARCHAR(512) DEFAULT NULL,
      status ENUM('active', 'cancelled') NOT NULL DEFAULT 'active',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_events_slug (slug),
      KEY idx_events_date (event_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS event_rsvps (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      event_id INT UNSIGNED NOT NULL,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(191) NOT NULL,
      guests TINYINT UNSIGNED NOT NULL DEFAULT 1,
      notes VARCHAR(500) DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_rsvp_event (event_id),
      CONSTRAINT fk_rsvp_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS donations (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      donor_name VARCHAR(120) NOT NULL,
      donor_email VARCHAR(191) NOT NULL,
      amount_cents INT UNSIGNED NOT NULL,
      frequency ENUM('one_time', 'monthly') NOT NULL DEFAULT 'one_time',
      fund VARCHAR(100) NOT NULL DEFAULT 'General Tithe & Ministry',
      note VARCHAR(500) DEFAULT NULL,
      reference_code VARCHAR(32) NOT NULL,
      ip_hash CHAR(64) DEFAULT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_donations_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [eventCount] = await db.execute('SELECT COUNT(*) AS cnt FROM events');
  if (Number(eventCount[0].cnt) === 0) {
    for (const ev of INITIAL_EVENTS) {
      await db.execute(
        `INSERT INTO events (slug, title, description, event_date, location, category, capacity, image)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [ev.slug, ev.title, ev.description, ev.event_date, ev.location, ev.category, ev.capacity, ev.image]
      );
    }
    console.log(`[DB] Seeded ${INITIAL_EVENTS.length} initial church events.`);
  }
}

export async function logAudit(adminId, action, targetType = null, targetId = null, ipHash = null) {
  try {
    const db = getPool();
    await db.execute(
      'INSERT INTO audit_logs (admin_id, action, target_type, target_id, ip_hash) VALUES (?, ?, ?, ?, ?)',
      [adminId, action, targetType, targetId ? String(targetId) : null, ipHash]
    );
  } catch (err) {
    console.error('[AuditLog]', err.message);
  }
}
