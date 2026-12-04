# Google Account Sign-In Setup Guide (Google OAuth 2.0)

Follow this guide to enable **"Continue with Google"** on BookBridge for both **local development** and **production deployment**.

---

## 1. Create a Google Cloud Project

1. Open [Google Cloud Console](https://console.cloud.google.com/) and sign in with a **personal `@gmail.com` account** *(college/work accounts sometimes disable project creation)*.
2. Click the **Project dropdown** at the top-left → **New Project**.
   - If you see *"Viewing projects in No organization"*, click **New Project** in the top-right of that popup (you do **not** need an organization).
3. Set **Project name:** `BookBridge` → leave Location as **No organization** → click **Create**.
4. Select `BookBridge` from the project dropdown at the top.

---

## 2. Configure Google Auth Platform (OAuth Consent Screen)

1. In the top Google Cloud search bar, search **`Google Auth Platform`** *(or open **☰ Menu → APIs & Services → OAuth consent screen**)* and click **Get started**.
2. **App Information:**
   - **App name:** `BookBridge`
   - **User support email:** Your email address
3. **Audience:** Choose **External** → **Next**.
4. **Contact Information:** Enter your email address → **Next** → agree to the policy → **Create**.
5. **Add Test Users (for local testing):**
   - In the left menu under **Google Auth Platform**, click **Audience**.
   - Under **Test users**, click **+ Add users**, enter the Gmail address(es) you will test with, and click **Save**.
   *(While Publishing Status is "Testing", only listed test users can sign in. Switch to **Publish App** before public launch!)*

---

## 3. Create OAuth 2.0 Client ID & Secret

1. In the left menu under **Google Auth Platform**, click **Clients** *(or **APIs & Services → Credentials**)* → **+ Create Client**.
2. Set **Application type:** `Web application`.
3. Set **Name:** `BookBridge Web`.
4. Under **Authorized JavaScript origins**, click **+ Add URI** and add:
   - Local development:
     ```text
     http://localhost:5173
     ```
   - Production (add when deploying):
     ```text
     https://your-app.vercel.app
     ```
5. Under **Authorized redirect URIs**, click **+ Add URI** and add:
   - Local development:
     ```text
     http://localhost:5000/api/v1/auth/google/callback
     ```
   - Production (add when deploying):
     ```text
     https://your-backend.onrender.com/api/v1/auth/google/callback
     ```
6. Click **Create** and copy your **Client ID** and **Client Secret**.

---

## 4. Configure Environment Variables

### Local Development (`server/.env`)
Add these 3 lines to `server/.env`:

```env
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_client_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/v1/auth/google/callback
```

Then restart the backend server:
```bash
npm run dev:server
```

### Production (Render / Railway)
Set these in your backend host's Environment Variables:

```env
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_client_secret
GOOGLE_CALLBACK_URL=https://your-backend.onrender.com/api/v1/auth/google/callback
```

---

## 5. How BookBridge Handles Google Sign-In

- Redirect route: `GET /api/v1/auth/google`
- Callback route: `GET /api/v1/auth/google/callback`
- New Google users are automatically created with `role: 'BOTH'` (can donate and request books — never `ADMIN`) and `isEmailVerified: true`.
- If a user already registered with the same email, their existing account is safely linked to `googleId` (unless `BANNED`, `SUSPENDED`, or `DELETED`).
- Authentication sets `httpOnly` `bb_access` and `bb_refresh` cookies and redirects back to `CLIENT_URL`.

---

## 6. Troubleshooting Common Errors

| Error | Cause & Fix |
| :--- | :--- |
| **`501 OAUTH_NOT_CONFIGURED`** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, or `GOOGLE_CALLBACK_URL` is missing in `server/.env`. Add them and restart `npm run dev:server`. |
| **`Error 400: redirect_uri_mismatch`** | The URI in Google Cloud Console doesn't match `GOOGLE_CALLBACK_URL` character-for-character (check `http` vs `https`, port `5000`, and no trailing `/`). |
| **`Error 403: access_denied` (App is in testing)** | Your Gmail isn't listed under **Google Auth Platform → Audience → Test users**, or click **Publish App** for public access. |
| **User redirected to `/` but not logged in (Production)** | Ensure `NODE_ENV=production` on the backend, both frontend & backend use `https://`, and `CLIENT_URL` on Render matches your exact Vercel URL. |
