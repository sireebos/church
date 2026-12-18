# The Heroes Faith Gospel Church Inc — Official Website & Editorial CMS

Full-stack church website, Sermons & Newsroom, Prayer/Contact Portal, and Staff Admin CMS built with **React 19 + Vite 6 + Tailwind CSS v4 + Express + MySQL (`mysql2/promise`)**.

## Tech Stack
- **Frontend:** React 19, Vite 6, React Router v7, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js + Express (`helmet`, `express-rate-limit`, `cookie-parser`, `multer` v2, `cors`, `nodemailer`)
- **Database:** MySQL 8.4 / MariaDB (`mysql2/promise` parameterized prepared statements)
- **Containerization:** Docker + Docker Compose (`Dockerfile`, `docker-compose.yml`)

## Quick Start (Local Development)
1. Copy `.env.example` to `.env` and configure MySQL credentials if using a local database (the server also falls back to built-in dummy sermons and content when MySQL is offline in development mode).
2. Install dependencies & run both Vite and Express:
   ```bash
   npm install
   npm run dev
   ```
   - Frontend: `http://localhost:5173/`
   - API Health: `http://localhost:4010/api/health`
   - Staff CMS: `http://localhost:5173/admin/login`

## Production Build & Docker
```bash
npm run build
docker compose up -d --build
```
