# BookBridge — Project File Structure Guide

A simple map of every folder and file in **BookBridge** so you know where everything lives and what each file does.

---

## Top-Level Folders & Files

| Path | What It Does |
| :--- | :--- |
| `client/` | **Frontend** — React + Vite + Tailwind CSS website |
| `server/` | **Backend** — Node.js + Express + Prisma + Socket.IO API |
| `.github/workflows/ci.yml` | GitHub Actions CI that runs lint, tests, and build automatically |
| `package.json` | Root shortcut scripts (`npm run dev:server`, `npm run dev:client`, etc.) |
| `README.md` | Project overview, local setup, and env variable reference |
| `DEPLOYMENT.md` | Step-by-step guide to deploy to Neon + Render + Vercel |
| `GOOGLE_AUTH_SETUP.md` | Step-by-step guide to set up "Continue with Google" login |
| `PROJECT_STRUCTURE.md` | This guide! |

---

## 1. Frontend (`client/`)

### Config & Public Assets
| File | Purpose |
| :--- | :--- |
| `client/.env` / `.env.example` | Frontend API & Socket URLs (`VITE_API_URL`, `VITE_SOCKET_URL`) |
| `client/index.html` | Main HTML shell, Google Fonts (`Nunito`, `Poppins`), PWA manifest link |
| `client/package.json` | Frontend libraries (`react`, `tailwindcss`, `axios`, `leaflet`, `socket.io-client`) |
| `client/tailwind.config.js` | Warm cream/coral/purple colors, rounded shapes, and dark mode setup |
| `client/vite.config.js` | Vite dev server + `/api` proxy to backend |
| `client/vercel.json` | Vercel routing rules + security headers |
| `client/eslint.config.js` | Frontend code linter rules |
| `client/public/manifest.webmanifest` | PWA install metadata (app name, theme color, icon) |
| `client/public/sw.js` | Service worker for offline PWA shell caching |
| `client/public/icons/icon.svg` | BookBridge app icon |
| `client/public/robots.txt` | Search engine crawl rules + sitemap pointer |

### Core Entry & Styles (`client/src/`)
| File | Purpose |
| :--- | :--- |
| `client/src/main.jsx` | App bootstrap (wraps Router, i18n, Theme, Toast, Auth, Socket providers) |
| `client/src/App.jsx` | All website routes (`/`, `/explore`, `/donate`, `/requests`, `/admin`, etc.) |
| `client/src/index.css` | Tailwind layers, rainbow search gradient, chat pattern, Leaflet map CSS fix |

### API Helpers (`client/src/api/`)
| File | Purpose |
| :--- | :--- |
| `client/src/api/client.js` | Shared Axios instance (`withCredentials: true`) + auto token refresh on 401 |
| `client/src/api/auth.api.js` | Login, register, verify email, password reset, profile, NGO docs, geocode |
| `client/src/api/books.api.js` | Home feed, search, ISBN lookup, donate/edit/delete book, wishlist & favorites |
| `client/src/api/requests.api.js` | Request book, approve/decline, confirm handover, history & reviews |
| `client/src/api/chat.api.js` | BookBridge AI chat, direct conversations, messages, notifications |
| `client/src/api/wanted.api.js` | Wanted board posts & donor responses |
| `client/src/api/admin.api.js` | Reports, blocks, and admin moderation/analytics calls |

### Global State (`client/src/context/`), Hooks & Languages
| File | Purpose |
| :--- | :--- |
| `client/src/context/AuthContext.jsx` | Current logged-in user state (`user`, `login`, `register`, `logout`) |
| `client/src/context/SocketContext.jsx` | Real-time Socket.IO connection for chat & live notifications |
| `client/src/context/ThemeContext.jsx` | Light / Dark mode toggle saved in `localStorage` |
| `client/src/context/ToastContext.jsx` | Pop-up success/error/info notifications |
| `client/src/hooks/usePageMeta.js` | Updates browser page title, description, and canonical URL for SEO |
| `client/src/i18n/index.jsx` | Multi-language switcher (`en`, `hi`, `mr`) |
| `client/src/i18n/en.json` | English UI text |
| `client/src/i18n/hi.json` | Hindi UI text |
| `client/src/i18n/mr.json` | Marathi UI text |

### Reusable UI Components (`client/src/components/`)
| Folder / File | Purpose |
| :--- | :--- |
| `layout/AppShell.jsx` | Main 3-zone rounded app layout (left sidebar + center content + right chat) |
| `layout/LeftSidebar.jsx` | Slim left icon menu + vertical purple "Donate a Book" button |
| `layout/TopBar.jsx` | Search bar, rainbow "search" button, language picker, wishlist badge, avatar |
| `layout/MobileTabBar.jsx` | Bottom navigation bar on mobile phones |
| `books/CategoryChips.jsx` | Horizontal category chips (All, Textbooks, Engineering, Medical, etc.) |
| `books/BookCard.jsx` | Book card showing cover, condition badge, city, distance, and Request button |
| `books/PopularCarousel.jsx` | "Recently Donated / Most Requested" horizontal scroll section |
| `books/FeatureBanner.jsx` | Stacked-books banner + impact counters + 3 curated list cards |
| `books/BookForm.jsx` | Donate / edit book form with ISBN autofill, 5-photo upload, and map pin picker |
| `chat/RightChatPanel.jsx` | BookBridge AI assistant (pre/post-login) + direct donor-receiver chats |
| `map/LocationPickerMap.jsx` | Interactive OpenStreetMap picker (search address, GPS button, drag pin) |
| `map/BookMapViewer.jsx` | Live map showing book pins, user GPS dot, distance, and directions link |
| `requests/RequestBookModal.jsx` | Popup modal to request a book with quantity and message |
| `requests/ReviewModal.jsx` | Star rating & review popup after donation completion |
| `safety/ReportModal.jsx` | Popup to report suspicious listings or abusive users |
| `common/AuthLayout.jsx` | Split rounded layout for Login / Register / Password pages |
| `common/ProtectedRoute.jsx` | Blocks pages if user isn't signed in (or isn't Admin) |

### Pages (`client/src/pages/`)
| File | Route | Purpose |
| :--- | :--- | :--- |
| `HomePage.jsx` | `/` | Main dashboard matching the UI reference |
| `ExplorePage.jsx` | `/explore` | Full-text search, filters, nearest sorting, and Grid / Live Map view |
| `BookDetailPage.jsx` | `/books/:idOrSlug` | Full book info, photos, donor card, map, Request/Save/Report/Block |
| `DonateBookPage.jsx` | `/donate`, `/donations/:id/edit` | Create or edit a book donation |
| `MyDonationsPage.jsx` | `/my-donations` | Donor stats + manage/pause/delete your donated books |
| `RequestsPage.jsx` | `/requests` | Track requests, approve/decline, unlocked contacts, live pickup map, handover |
| `SavedBooksPage.jsx` | `/wishlist`, `/favorites` | View saved wishlist and favorited books |
| `WantedBoardPage.jsx` | `/wanted` | Post needed books or respond if you have a copy to donate |
| `NotificationsPage.jsx` | `/notifications` | Real-time notification feed + Mark All Read |
| `ChatPage.jsx` | `/chat` | Full-screen chat page on mobile |
| `ProfilePage.jsx` | `/profile` | Edit profile, exact GPS location, avatar upload, NGO verification, delete account |
| `AdminPage.jsx` | `/admin` | Admin analytics, NGO approvals, listing moderation, reports, users, audit logs |
| `StaticInfoPages.jsx` | `/about`, `/faq`, `/contact`, `/safety-tips`, `/privacy`, `/terms` | Informational, safety, and legal pages |
| `auth/*.jsx` | `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Authentication & account recovery screens |

---

## 2. Backend (`server/`)

### Database & Config
| File | Purpose |
| :--- | :--- |
| `server/.env` / `.env.example` | Database URL, JWT secrets, Google OAuth, Cloudinary, SMTP, Gemini keys |
| `server/prisma/schema.prisma` | All 21 PostgreSQL tables, relations, enums, and indexes |
| `server/prisma/migrations/20261201000000_init/migration.sql` | SQL that creates all tables + PostgreSQL Full-Text Search trigger |
| `server/prisma/seed.js` | Populates categories, subjects, cities, sample books, and local demo users |
| `server/src/server.js` | Starts HTTP + Socket.IO server, expiry cron job, and graceful shutdown |
| `server/src/app.js` | Express setup: Helmet, CORS whitelist, rate limits, cookies, routes, errors |
| `server/src/config/env.js` | Validates `.env` values on startup (enforces strong secrets in production) |
| `server/src/config/prisma.js` | Shared PostgreSQL Prisma client |
| `server/src/config/cloudinary.js` | Uploads/deletes images & PDFs directly from memory to Cloudinary |
| `server/src/config/mailer.js` | Sends verification, reset, and request emails via SMTP (logs locally if unset) |
| `server/src/config/logger.js` | Structured request & error logging via Pino |

### Routes, Controllers, Services & Validators (`server/src/`)
Each feature follows a clean 4-layer flow: **Route → Validator → Controller → Service**:

- **`routes/v1/`** — URL endpoints (`/api/v1/auth`, `/users`, `/books`, `/requests`, `/donations`, `/wanted`, `/chat`, `/notifications`, `/wishlist`, `/favorites`, `/reports`, `/blocks`, `/admin`, `/taxonomy`, `/health`, `/docs`, plus `/sitemap.xml`)
- **`validators/`** — Zod schemas that reject invalid inputs before they hit business logic
- **`controllers/`** — Reads `req`, calls service, sends JSON response
- **`services/`** — Core business logic (`aiChat.service.js`, `geocode.service.js`, `isbn.service.js`, `request.service.js`, `admin.service.js`, `audit.service.js`, etc.)
- **`middleware/`** — JWT cookie auth & role guards (`auth.js`), file memory upload (`upload.js`), rate limits (`rateLimiters.js`), XSS sanitization (`sanitize.js`), CAPTCHA (`captcha.js`), central error handler (`errorHandler.js`)
- **`sockets/index.js`** — Authenticated Socket.IO `/chat` and `/notifications` namespaces
- **`jobs/expiry.job.js`** — Background timer that auto-expires stale listings & pending requests
- **`docs/openapi.js`** — OpenAPI 3.0 spec powering `/api/v1/docs`
- **`utils/`** — Custom errors (`AppError.js`), `asyncHandler.js`, `distance.js` (Haversine), `slugify.js`, `bookTransitions.js` (state machine)

### Automated Tests (`server/tests/`)
| File | What It Tests |
| :--- | :--- |
| `health.test.js` | `/api/v1/health`, 404 JSON format, and `/api/v1/docs/openapi.json` |
| `auth.test.js` | Register, login, cookies, email verify, password reset, profile privacy, role escalation block |
| `book.test.js` | Donate book, pause/resume/edit/delete, ISBN lookup, exact coordinates |
| `search.test.js` | Search, category/condition filters, nearest distance sorting, wishlist & favorites |
| `request.test.js` | Request caps, contact privacy masking/reveal, auto-decline, dual handover, reviews |
| `chat.test.js` | AI chat, direct/support threads, notifications, blocked-user protection |
| `admin.test.js` | Admin-only RBAC, NGO verification, report resolution, user suspension, audit logs |
| `wanted.test.js` | Wanted board posts, donor responses, status updates, and `/sitemap.xml` |
