# BookBridge Deployment Guide

Step-by-step instructions to deploy **BookBridge** to production using:
- **Neon** (or Supabase) → Managed PostgreSQL
- **Render** (or Railway) → Node.js + Express + Socket.IO Backend
- **Vercel** → React + Vite Frontend
- **Cloudinary** → Image & PDF storage
- **Brevo / Resend** → Transactional SMTP email

---

## 1. Prepare Production Secrets

Generate two distinct 64-character random secrets for JWT access and refresh tokens:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **Important:** In `NODE_ENV=production`, the server will refuse to start if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` starts with `dev_`, is shorter than 32 characters, or if both secrets are identical.

---

## 2. Database Setup (Neon PostgreSQL)

1. Sign in to [Neon](https://neon.tech) and create a new project (`bookbridge`).
2. Copy the **Connection String** (make sure it includes `?sslmode=require`).
3. Run the versioned Prisma migrations and initial taxonomy/location seed from your local terminal:

```bash
DATABASE_URL="postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require" npm --prefix server run prisma:deploy
DATABASE_URL="postgresql://user:pass@ep-xxx.neon.tech/neondb?sslmode=require" npm --prefix server run prisma:seed
```

> **Note:** In `NODE_ENV=production`, `prisma:seed` seeds **Categories, Subjects, and Cities only** (skipping demo user accounts with default passwords). To create an initial production admin during seed, pass `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`:
> ```bash
> NODE_ENV=production SEED_ADMIN_EMAIL="admin@yourdomain.com" SEED_ADMIN_PASSWORD="StrongPassword123!" DATABASE_URL="..." npm --prefix server run prisma:seed
> ```

---

## 3. Deploy Backend (Render)

Render keeps a persistent Node.js server running, which is required for Socket.IO real-time chat and notifications.

1. Push your repository to GitHub.
2. In [Render](https://render.com), click **New + → Web Service** and connect your GitHub repo.
3. Configure service settings:
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:**
     ```bash
     npm ci && npx prisma generate && npx prisma migrate deploy
     ```
   - **Start Command:**
     ```bash
     npm start
     ```
   - **Health Check Path:** `/api/v1/health`
4. Add **Environment Variables** in Render:

| Variable | Example / Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `PORT` | `5000` *(or Render default)* |
| `DATABASE_URL` | Your Neon `?sslmode=require` URL |
| `CLIENT_URL` | `https://your-app.vercel.app` *(update right after Vercel deploy)* |
| `JWT_ACCESS_SECRET` | 64-char random hex string #1 |
| `JWT_REFRESH_SECRET` | 64-char random hex string #2 |
| `JWT_ACCESS_EXPIRES_IN` | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | `7d` |
| `CLOUDINARY_CLOUD_NAME` | From Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | From Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | From Cloudinary dashboard |
| `SMTP_HOST` | `smtp-relay.brevo.com` *(or `smtp.resend.com`)* |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | Your SMTP username |
| `SMTP_PASS` | Your SMTP password / API key |
| `EMAIL_FROM` | `BookBridge <no-reply@yourdomain.com>` |
| `GOOGLE_CLIENT_ID` | *(Optional)* See [GOOGLE_AUTH_SETUP.md](./GOOGLE_AUTH_SETUP.md) |
| `GOOGLE_CLIENT_SECRET` | *(Optional)* See [GOOGLE_AUTH_SETUP.md](./GOOGLE_AUTH_SETUP.md) |
| `GOOGLE_CALLBACK_URL` | `https://your-backend.onrender.com/api/v1/auth/google/callback` |
| `GEMINI_API_KEY` | *(Optional)* Enhances BookBridge AI chat replies |
| `CAPTCHA_SECRET_KEY` | *(Optional)* Cloudflare Turnstile secret key |
| `REQUIRE_LISTING_MODERATION` | `false` *(or `true` to hold new listings for admin approval)* |

5. Deploy and copy your Render URL (e.g., `https://bookbridge-api.onrender.com`).

---

## 4. Deploy Frontend (Vercel)

1. In [Vercel](https://vercel.com), click **Add New → Project** and import the GitHub repo.
2. Configure project settings:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   *(SPA fallback rewrites and security headers are already configured in `client/vercel.json`.)*
3. Add **Environment Variables** in Vercel:

| Variable | Value |
| :--- | :--- |
| `VITE_API_URL` | `https://bookbridge-api.onrender.com/api/v1` |
| `VITE_SOCKET_URL` | `https://bookbridge-api.onrender.com` |
| `VITE_APP_NAME` | `BookBridge` |

4. Deploy and copy your Vercel URL (e.g., `https://bookbridge.vercel.app`).

---

## 5. Final Cross-Origin Wiring & Verification

1. Go back to **Render → Environment** and set:
   ```env
   CLIENT_URL=https://bookbridge.vercel.app
   ```
   *(If using a custom domain as well, separate multiple origins with commas: `https://bookbridge.org,https://bookbridge.vercel.app`.)*
2. If using Google Login, add your Vercel origin and Render callback URI in Google Cloud Console (see [GOOGLE_AUTH_SETUP.md](./GOOGLE_AUTH_SETUP.md)).
3. Verify your live deployment:
   - `https://bookbridge-api.onrender.com/api/v1/health` → `"status": "ok"`, `"database": "connected"`
   - `https://bookbridge-api.onrender.com/api/v1/docs` → Swagger API documentation
   - `https://bookbridge-api.onrender.com/sitemap.xml` → Dynamic XML sitemap
   - `https://bookbridge.vercel.app` → Register, log in, donate a book with map pin, request, and test live chat!

---

## 6. Production Security Checklist

- [ ] `NODE_ENV=production` enabled on Render
- [ ] Distinct 64-character `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
- [ ] `CLIENT_URL` locked strictly to your Vercel/custom domain (no `*`)
- [ ] HTTPS active on both frontend and backend (required for `httpOnly`, `Secure`, `SameSite=None` cookies)
- [ ] Cloudinary keys configured (no disk uploads)
- [ ] Neon PostgreSQL SSL enabled (`?sslmode=require`)
- [ ] Google OAuth Consent Screen set to **In Production** (if enabled for public users)
