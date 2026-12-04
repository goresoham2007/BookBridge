# BookBridge

**Donate. Share. Educate.**

BookBridge is a production-ready community platform where individuals and organizations donate unused textbooks, exam guides, study notes, and educational materials directly to students and verified NGOs.

---

## Tech Stack

- **Frontend:** React (Vite), JavaScript, Tailwind CSS, React Router, Axios, Socket.IO Client, Leaflet + OpenStreetMap, custom i18n (`en`, `hi`, `mr`), PWA
- **Backend:** Node.js, Express, JavaScript, Socket.IO (`/chat`, `/notifications`), BookBridge AI (`/api/v1/chat/ai`), Zod, Pino, Nodemailer
- **Database:** PostgreSQL + Prisma ORM (versioned migrations + Full-Text Search `tsvector` GIN trigger + seed script)
- **Media:** Cloudinary (memory-only `multer` buffers; no images saved on server disk)
- **Security:** `helmet`, strict `cors` origin whitelist, `express-rate-limit`, `httpOnly` + `SameSite` + `Secure` JWT cookies, `bcrypt`, input sanitization, prepared queries via Prisma

### Dedicated Guides
- **[PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)** — Simple file-by-file map of `client/` and `server/`
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** — Full step-by-step deployment guide for Neon + Render + Vercel
- **[GOOGLE_AUTH_SETUP.md](./GOOGLE_AUTH_SETUP.md)** — Step-by-step Google Cloud OAuth 2.0 setup for local & production

---

## Local Setup

### 1. Prerequisites
- Node.js `>= 20`
- PostgreSQL database (local, [Neon](https://neon.tech), or [Supabase](https://supabase.com))
- [Cloudinary](https://cloudinary.com) account (for book photos, avatars, and NGO documents)
- SMTP credentials via Brevo or Resend (optional locally; emails log to console when omitted)

### 2. Configure Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Set `DATABASE_URL` in `server/.env` and generate strong 64-char random strings for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.

### 3. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 4. Generate Prisma Client, Run Migrations & Seed
```bash
npm --prefix server run prisma:generate
npm --prefix server run prisma:deploy
npm --prefix server run prisma:seed
```

Seeded demo accounts (password: `BookBridge@123`):
- **Admin:** `admin@bookbridge.org`
- **Donor:** `donor@bookbridge.org`
- **Student:** `student@bookbridge.org`
- **Verified NGO:** `ngo@bookbridge.org`

### 5. Run Development Servers
```bash
npm run dev:server   # http://localhost:5000 (API docs: /api/v1/docs)
npm run dev:client   # http://localhost:5173
```

---

## Environment Variables Reference

### Server (`server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | `development`, `test`, or `production` |
| `PORT` | No | Express port (default `5000`) |
| `CLIENT_URL` | Yes | Allowed frontend origin(s), comma-separated |
| `DATABASE_URL` | Yes | PostgreSQL connection string (with `?sslmode=require` on Neon) |
| `JWT_ACCESS_SECRET` | Yes | 32+ char secret (must not start with `dev_` in production) |
| `JWT_REFRESH_SECRET` | Yes | Distinct 32+ char secret for refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | No | Default `15m` |
| `JWT_REFRESH_EXPIRES_IN` | No | Default `7d` |
| `COOKIE_DOMAIN` | Prod | Cookie domain if sharing across subdomains |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | Optional | OAuth callback URL (`https://api.yourdomain.com/api/v1/auth/google/callback`) |
| `CLOUDINARY_CLOUD_NAME` | Yes (uploads) | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes (uploads) | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes (uploads) | Cloudinary API secret |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Prod | Brevo / Resend SMTP settings |
| `EMAIL_FROM` | Prod | Verified sender identity |
| `CAPTCHA_SECRET_KEY` | Optional | Cloudflare Turnstile secret key |
| `GEMINI_API_KEY` | Optional | Gemini API key for enhanced BookBridge AI chat responses |
| `MAX_ACTIVE_REQUESTS_PER_USER` | No | Default `5` |
| `LISTING_EXPIRY_DAYS` | No | Default `45` |
| `REQUEST_EXPIRY_DAYS` | No | Default `14` |
| `REQUIRE_LISTING_MODERATION` | No | `true` to hold new listings in `PENDING_VERIFICATION` |

### Client (`client/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes | Backend API base URL (e.g. `https://api.yourdomain.com/api/v1`) |
| `VITE_SOCKET_URL` | Yes | Backend Socket.IO origin (e.g. `https://api.yourdomain.com`) |

---

## Deployment Guide (Neon + Render + Vercel)

### 1. Database — Neon PostgreSQL
1. Create a Neon project and copy the pooled & direct connection strings.
2. From your local machine or CI, run:
   ```bash
   DATABASE_URL="postgresql://..." npm --prefix server run prisma:deploy
   DATABASE_URL="postgresql://..." npm --prefix server run prisma:seed
   ```

### 2. Backend — Render (or Railway)
1. Create a Web Service pointing to `server/` (Root Directory: `server`).
2. **Build Command:** `npm ci && npx prisma generate && npx prisma migrate deploy`
3. **Start Command:** `npm start`
4. **Health Check Path:** `/api/v1/health`
5. Add all production environment variables (`NODE_ENV=production`, `DATABASE_URL`, distinct 64-char `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`, `CLIENT_URL=https://your-app.vercel.app`, Cloudinary, SMTP).

### 3. Frontend — Vercel
1. Import the repository into Vercel with **Root Directory** set to `client`.
2. **Build Command:** `npm run build` | **Output Directory:** `dist` (SPA rewrites configured via `client/vercel.json`).
3. Set `VITE_API_URL` and `VITE_SOCKET_URL` to your Render backend URL.
4. Redeploy and verify `/api/v1/health` shows `"database": "connected"`.

---

## Testing & CI

```bash
npm --prefix server run lint
npm --prefix server test
npm --prefix client run lint
npm --prefix client run build
```

GitHub Actions (`.github/workflows/ci.yml`) runs lint, Prisma generation, Jest + Supertest API tests, and the Vite production build on every push and pull request.

---

## Production Security Checklist

- [ ] `NODE_ENV=production` enforced (enables `Secure` + `SameSite=None` cookies and blocks default dev secrets)
- [ ] Distinct 64-character random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` stored in host secrets manager
- [ ] `CLIENT_URL` locked strictly to production Vercel domain (no `*` wildcards)
- [ ] HTTPS enabled on both Vercel and Render so `httpOnly` cookies only travel over TLS
- [ ] Cloudinary API keys set; zero user uploads stored on ephemeral server disk
- [ ] Magic-byte MIME verification (`JPEG`/`PNG`/`WEBP`/`PDF`) and size caps enforced (`5 MB` images, `8 MB` NGO PDFs)
- [ ] Rate limiting active on global API, login, register, password reset, and request creation
- [ ] Cloudflare Turnstile `CAPTCHA_SECRET_KEY` enabled for production signup, login, and requests
- [ ] PostgreSQL SSL enabled (`?sslmode=require`) and Prisma migrations (`prisma migrate deploy`) used instead of `db push`
- [ ] `tokenVersion` incremented on password reset, password change, suspension, ban, and account deletion
