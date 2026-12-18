# Deployment Guide — The Heroes Faith Gospel Church Inc

This guide explains how to deploy **The Heroes Faith Gospel Church Inc** (`React 19 + Vite 6 + Express 4 + MySQL 8.4`) yourself on a VPS with Docker, on Tanzahost, or directly with Node.js + PM2.

---

## Quick Interactive Installation Wizard

Run the built-in setup wizard on your server or local machine:

```bash
npm run setup
```

The wizard ([scripts/install.mjs](file:///home/sireebos/Desktop/church/scripts/install.mjs)) walks you through:
1. Choosing **Docker Compose**, **Bare-Metal Node.js + MySQL**, or **Tanzahost (`church-deploy.zip`)**.
2. Configuring `PORT`, `SITE_URL`, `CLIENT_ORIGIN`, `COOKIE_SECURE`, and Staff CMS admin credentials.
3. Auto-generating a 96-character `SESSION_SECRET` and strong MySQL passwords, then writing `.env` (`0600` permissions, backing up any existing `.env` to `.env.bak`).
4. Optionally running `npm ci`, `npm run build`, `docker compose up -d --build`, and verifying `/api/health`.

---

## 1. Prepare Environment Variables (`.env`)

Start from `.env.example` and create a `.env` file on your server:

```bash
cp .env.example .env
```

Generate a strong `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Set these required values in `.env` for production:

```env
PORT=4030
NODE_ENV=production

# Set to true when serving over HTTPS (recommended in production)
COOKIE_SECURE=true

# Exact public URL(s) of your site (comma-separated if multiple, no trailing slash)
CLIENT_ORIGIN=https://yourdomain.com,https://www.yourdomain.com
SITE_URL=https://yourdomain.com

# MySQL 8.4 / MariaDB connection
# Note: server/db.js supports both MYSQL_* and DB_* (DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE)
MYSQL_HOST=db
MYSQL_PORT=3306
MYSQL_USER=church_user
MYSQL_PASSWORD=REPLACE_WITH_STRONG_DB_PASSWORD
MYSQL_ROOT_PASSWORD=REPLACE_WITH_STRONG_ROOT_PASSWORD
MYSQL_DATABASE=grace_harbor_church
MYSQL_SSL=false

# Paste output of the crypto command above
SESSION_SECRET=REPLACE_WITH_96_CHAR_RANDOM_HEX_SECRET

# Initial Staff CMS admin (seeded once when the admins table is empty)
ADMIN_NAME=The Heroes Faith Gospel Church Inc
ADMIN_EMAIL=admin@heroesfaithgospel.org
ADMIN_PASSWORD=REPLACE_WITH_STRONG_ADMIN_PASSWORD
```

> **Important:** `CLIENT_ORIGIN` must match the exact `https://...` origin in the browser address bar, or `POST` requests (login, prayer requests, CMS edits) will be rejected by CORS.

---

## Option A: Deploy on a VPS with Docker Compose (Recommended)

### Prerequisites on the Server (Ubuntu / Debian)
- Docker & Docker Compose v2 (`docker compose version`)
- Node.js 22+ (only needed on the host if you build `dist/` outside Docker; see step 2)

### Steps
1. **Upload or clone the project** onto your server (e.g., `/opt/church`), excluding `node_modules` and local `.env`.
2. **Install dependencies and build the frontend** (required because `Dockerfile` copies `node_modules` and `dist` from the project directory):
   ```bash
   cd /opt/church
   npm ci
   npm run build
   ```
3. **Create `.env`** as shown in Section 1 (`MYSQL_HOST=db` when using `docker-compose.yml`).
4. **Start MySQL 8.4 and the Express app**:
   ```bash
   docker compose up -d --build
   ```
5. **Verify containers and health endpoint**:
   ```bash
   docker ps --filter "name=grace_harbor"
   curl http://127.0.0.1:4030/api/health
   ```
   Expected response:
   ```json
   {"ok":true,"service":"grace-harbor-church-api","env":"production"}
   ```
6. **Put Nginx + HTTPS (Certbot) in front of port `4030`**:
   ```nginx
   server {
       server_name yourdomain.com www.yourdomain.com;

       client_max_body_size 15M;

       location / {
           proxy_pass http://127.0.0.1:4030;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
   Then run:
   ```bash
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

---

## Option B: Deploy on Tanzahost (Dashboard)

1. **Create / select a Project** in your Tanzahost account (with an available app slot).
2. **Create a MySQL 8.4 database** in that project and attach it to your app.
   - Tanzahost automatically injects `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD`.
   - `server/db.js` already supports these `DB_*` variables automatically.
3. **Set App Environment Variables** in Tanzahost:
   - `NODE_ENV=production`
   - `COOKIE_SECURE=true`
   - `SESSION_SECRET=<96-char hex string>`
   - `CLIENT_ORIGIN=https://<your-tanzahost-or-custom-domain>`
   - `SITE_URL=https://<your-tanzahost-or-custom-domain>`
   - `ADMIN_NAME=The Heroes Faith Gospel Church Inc`
   - `ADMIN_EMAIL=admin@heroesfaithgospel.org`
   - `ADMIN_PASSWORD=<strong password>`
4. **Build & Package the App** locally before uploading (exclude `node_modules`, `.env`, and `Dockerfile` / `docker-compose.yml` if using Tanzahost's Node.js buildpack so it runs `npm install` and `npm start` cleanly):
   ```bash
   npm run build
   zip -r church-deploy.zip package.json package-lock.json index.html vite.config.js src server public dist
   ```
5. **Deploy** the archive (or push the Git repo) in Tanzahost, then verify `https://<your-app-url>/api/health`.

---

## Option C: Deploy Directly with Node.js + MySQL + PM2

1. Install **Node.js 22+** and **MySQL 8.4** on the server.
2. Create a MySQL database and user:
   ```sql
   CREATE DATABASE grace_harbor_church CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'church_user'@'localhost' IDENTIFIED BY 'STRONG_PASSWORD';
   GRANT ALL PRIVILEGES ON grace_harbor_church.* TO 'church_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
3. Configure `.env` with `MYSQL_HOST=127.0.0.1` and your database credentials.
4. Install, build, and start with PM2:
   ```bash
   npm ci
   npm run build
   npm install -g pm2
   pm2 start server/index.js --name church-app
   pm2 save
   pm2 startup
   ```

---

## Post-Deploy Checklist

- **Homepage & Theme Switcher:** Open `https://yourdomain.com/` and verify `04 · Swiss Editorial` loads by default, with `01`–`04` and Light/Dark mode working in the navbar.
- **Health Check:** `GET /api/health` returns `200` with `{"ok":true,"service":"grace-harbor-church-api","env":"production"}`.
- **Staff CMS Login:** Visit `/admin/login` and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`, then change the password or create staff accounts as needed.
- **Uploads Persistence:** Ensure `public/uploads` is writable (`docker-compose.yml` mounts `./public/uploads:/app/public/uploads`).
- **Backups:** Schedule regular `mysqldump` backups of `grace_harbor_church` and back up `public/uploads/`.
