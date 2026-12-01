# Prakriti — Persistent Project Memory & Standings

> **Living Context File** — Automatically loaded by Antigravity for this workspace.
> Update the **Current Project Standings** section below and append dated entries to `.project-memory/PROJECT_STANDINGS.md` whenever significant changes, builds, tests, or milestones happen.
> Both `GEMINI.md` and `.project-memory/` are listed in `.gitignore` so they are never committed.

---

## 1. Project Identity & Overview
- **Name**: `prakriti-organic-marketplace` (backend: `prakriti-backend`)
- **Domain**: Bilingual (English / हिन्दी) farm-to-doorstep organic food marketplace for the Indian market (capstone / full-stack web app).
- **Root Path**: `d:\LPU\SEM 5\INT257\Project\main_folder\prakriti`
- **Architecture**: Next.js 15 (App Router) frontend (`src/app/`, `src/views/`, `src/components/`) backed by the intact Express 5 + PostgreSQL modular monolith (`backend/`), plus 3D asset generator (`blender/`) and design spec (`figma/`).

---

## 2. Historical Evolution (Previous Standings)
1. **v1.0 (Initial Capstone Frontend)**:
   - Awwwards-style bilingual UI (`EN`/`हिं`), 12 core features (Eco impact & plastic calculator, Reward wheel + quiz + challenges, Journal, 4 roles & dashboards, Seller reviews, Razorpay-style dummy gateway, Food Clubs, Recipes, Subscriptions, Coupons, 7-stage live order tracking). Originally localStorage-backed.
2. **v1.1 (Dual Buying Modes & Farmer Direct)**:
   - Added two buying modes: **Retailer** (any qty, 24–48h) vs **Farmer-direct** (lower price, MOQ enforced, 3–7 days farm shipping).
   - Added Farmer dashboard *Harvests & Direct Offers* and *Direct Orders*, public farmer profiles (`/farmer/:id`), verified-buyer reviews for farmers/sellers, and scroll-driven `Orbit` section on Home.
3. **v1.2 (Role-Gated UI & PBR/GLB 3D)**:
   - Enforced customer-only `<Gate>` on buying routes (`/shop`, `/product/:id`, `/checkout`, `/clubs`, `/recipes`, `/subscribe`, `/rewards`); Sellers/Farmers/Admins see Dashboard, Journal, Eco Impact only.
   - Rebuilt `Orbit` with trigonometric placement; upgraded `HeroScene.jsx` produce with procedural PBR textures and added scanned CC0 `public/models/avocado.glb`.
4. **Fullstack v4 (Express + PostgreSQL Backend)**:
   - Replaced client-only business state with Express 5 + PostgreSQL backend (`backend/`).
   - `src/store.js` (Zustand persist `v6`) keeps only `lang`, `token`, `user`, `cart`, `couponCode` locally; all catalog, pricing, orders, payments, clubs/Vault, subscriptions, rewards, and admin controls are server-authoritative.
   - Added `migrations/001_init.sql`, `002_product_rating.sql`, `003_request_stage.sql`, Vitest + Supertest integration suite (`backend/tests/`), Docker setup (`backend/Dockerfile`, `backend/docker-compose.yml`).
5. **Next.js Frontend & Tailwind CSS v4 Migration (2026-12-01)**:
   - Migrated frontend from React 18 + Vite + `react-router-dom` (`HashRouter`) to **Next.js 15.5.29 App Router** (`src/app/`) while keeping `backend/` Express + Postgres architecture intact.
   - Converted `src/styles.css` from plain CSS to **Tailwind CSS v4** (`tailwindcss@4.3.5` + `@tailwindcss/postcss`, `postcss.config.mjs`) with `@theme`/`@theme inline` design tokens, `@layer base`, and `@layer components` (`@apply` utilities + preserved GSAP/3D/keyframe/responsive hooks).
   - Moved page components from `src/pages/` to `src/views/` (preventing Next.js Pages Router conflicts), replaced `src/App.jsx` + `src/main.jsx` + `index.html` + `vite.config.js` with `src/app/layout.jsx`, `src/components/AppShell.jsx`, `src/app/**/page.jsx`, and `next.config.mjs`.
   - Updated `src/store.js` (`skipHydration: true` + deterministic `useNow` initial timestamp) and `useIsoLayout` in `src/components/ui.jsx` for zero-mismatch SSR hydration; updated `src/api.js` (`NEXT_PUBLIC_API_URL || '/api'`) and `HeroScene.jsx` (`/models/avocado.glb`).

---

## 3. Tech Stack & Directory Map

### Frontend (`src/`, root `package.json`, `next.config.mjs`)
- **Stack**: Next.js `15.5.29` (App Router), React `18.3.1`, Tailwind CSS `4.3.5` (`@tailwindcss/postcss`, `postcss.config.mjs`), Zustand `4.5.5`, GSAP `3.12.5` + `ScrollTrigger`, Lenis `1.1.13`, Three.js `0.169.0` + custom WebGL shaders, Framer Motion `11.11.0`.
- **API Rewrite Proxy (`next.config.mjs`)**: Rewrites `/api/:path*` to `API_PROXY_TARGET` / `NEXT_PUBLIC_PROXY_TARGET` or `http://localhost:4000` (skipped when `NEXT_PUBLIC_API_URL` is a full `http(s)://` URL).
- **Entry, Shell & State**:
  - `src/app/layout.jsx`: Server root layout with metadata/viewport, Google Fonts (`Fraunces`, `Manrope`, `DM Mono`, `Noto Sans Devanagari`, `Tiro Devanagari Hindi`), `../styles.css`, and `<AppShell>`.
  - `src/app/**/page.jsx` & `src/app/not-found.jsx`: App Router routes for `/`, `/shop`, `/product/[id]`, `/seller/[id]`, `/farmer/[id]`, `/checkout`, `/clubs`, `/recipes`, `/subscribe`, `/journal`, `/journal/[id]`, `/eco`, `/rewards`, `/auth`, `/admin-login`, `/dashboard`, and `*` fallback.
  - `src/components/AppShell.jsx`: Client shell managing Lenis+GSAP ticker, `useStore.persist.rehydrate()` + `hydrated` flag, `bootstrap()`, 10s polling (`refreshOrders`, `settleClubs`), `ReadyContext`, `<Gate>` customer guard, `<ErrorBoundary>`, `<Preloader>`, `<Nav>`, `<CartDrawer>`, `<Toast>`, `<FakePay>`, `<Curtain>`, `<Footer>`.
  - `src/store.js`: Zustand store (`prakriti-store` v6, `skipHydration: true` rehydrated in `AppShell`, deterministic `useNow` initial state for SSR).
  - `src/api.js`: Fetch client using `process.env.NEXT_PUBLIC_API_URL || '/api'`, attaches `Bearer` token, triggers `onAuthExpired` on `TOKEN_INVALID`.
  - `src/payments.js`: Loads `checkout.razorpay.com/v1/checkout.js` or dispatches `prk-fakepay` event for `<FakePay />` demo QR flow.
  - `src/i18n.js`: Client `useI18n()` hook (`t`, `L`, `lang`, `sellerName`) backed by `src/data/hi.js`.
- **Views (`src/views/`)**:
  - `Home.jsx`, `Shop.jsx`, `Product.jsx`, `Seller.jsx`, `Checkout.jsx`, `Clubs.jsx`, `Recipes.jsx`, `Subscribe.jsx`, `Journal.jsx` (`Journal` & `Article`), `Eco.jsx`, `Rewards.jsx`, `Auth.jsx`, `AdminLogin.jsx`, `Dashboard.jsx`.
- **Components (`src/components/`)**:
  - `AppShell.jsx`, `Chrome.jsx`, `HeroScene.jsx`, `EcoGlobe.jsx`, `Orbit.jsx`, `FakePay.jsx`, `Autopay.jsx`, `ui.jsx`.
- **Data (`src/data/`)**: `catalog.js`, `content.js`, `gallery.js`, `hi.js`, `longform.js`.
- **3D & Design**: `blender/generate_produce.py`, `public/models/avocado.glb`, `figma/DESIGN_SYSTEM.md`, `src/styles.css`.

### Backend (`backend/`, ESM Node `>=18`)
- **Stack**: Express `5.3.0`, `pg` `8.23.1`, `zod` `4.6.7`, `jsonwebtoken` `9.0.3`, `bcryptjs` `3.0.3`, `razorpay` `2.9.8`, `cloudinary` `2.11.0`, `multer` `2.5.0`, `helmet` `8.3.0`, `cors` `2.8.6`, `express-rate-limit` `8.7.5`, Vitest `5.1.1` + Supertest `7.3.2`.
- **Core (`backend/src/`)**:
  - `server.js`: Runs `migrate()`, starts Express on `PORT` (4000), runs 60s interval for `settleClubs()` and `releaseStale()`.
  - `app.js`: Helmet, CORS, rate limiters (`600/15m` `/api`, `30/15m` `/api/auth`, disabled in `test`), raw webhook mounted before JSON parser.
  - `config.js`: Env config (`DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS` defaulting to `http://localhost:3000,http://localhost:5173`, `RAZORPAY_*`, `CLOUDINARY_URL`, `ENABLE_DEMO`).
  - `db.js`, `lib.js`, `pricing.js`, `migrate.js`, `seed.js`.
- **Routes (`backend/src/routes/`)**: `auth.js`, `catalog.js`, `commerce.js`, `engage.js`, `admin.js`.
- **Services (`backend/src/services/`)**: `orders.js`, `payments.js`, `razorpay.js`, `clubs.js`, `subs.js`, `rewards.js`.
- **Migrations (`backend/migrations/`)**: `001_init.sql`, `002_product_rating.sql`, `003_request_stage.sql`.
- **Tests (`backend/tests/`)**: `global-setup.js`, `helpers.js`, `auth.test.js`, `catalog.test.js`, `orders.test.js`, `payments.test.js`, `engage.test.js`, `frontend-store.test.js`.

---

## 4. Key Architecture Invariants & Security Rules
- **Authoritative Server Pricing**: Client prices/totals are ignored; `pricing.js` + `services/orders.js` + `services/subs.js` compute everything from DB prices & coupon rules.
- **Transactional Stock & Concurrency**: `orders.js` locks sorted `products` & `farmer_offers` rows (`FOR UPDATE`), deducts stock on creation, and restores stock on payment failure/abandonment (`releaseStale` 30m) or cancellation (`cancelOrder`).
- **Role & Status Enforcement**: `auth()` reloads user role/status from DB on every request; sellers/farmers require `status = 'active'` (`approved` middleware) to mutate catalog/offers. `ADMIN` cannot self-register.
- **Payments & Idempotency**: Razorpay orders created server-side in paise; `/payments/verify` and `/payments/webhook` verify HMAC-SHA256; `payment_events` deduplicates webhook events; `settlePaid()` is idempotent and auto-refunds if order/club/sub became unavailable. Fake QR gateway (`demoResolve`) is hard-disabled when real Razorpay keys exist or `NODE_ENV=production`.
- **Food Clubs & Vault**: `joinClub` locks the club row (`FOR UPDATE`); expired unfilled clubs settle to `FAILED` and credit members' Vault (`club_transactions`), refundable to original payment method.
- **Rewards & Reviews**: Server-side wheel RNG, quiz grading, SQL-verified challenge claims, and ledgered `reward_transactions` with `dedupe_key`. Reviews restricted to verified buyers with a delivered (`stage = 6`) order item.

---

## 5. Known Limits
1. **Subscriptions**: No automatic recurring debit yet—only the first monthly instalment is collected via Razorpay; subsequent cycles require `POST /api/subscriptions/:id/pay-next` (or Razorpay Subscriptions/e-mandate integration). Note `src/components/Autopay.jsx` is a simulated UI modal.
2. **Email Delivery**: Not wired to SMTP/provider; verification and reset tokens are only returned in non-production (`devVerifyToken`, `devToken`).
3. **Seller Payouts**: `seller_settlements` (8% commission) are recorded on item delivery (`stage = 6`), but actual bank payouts are not executed.
4. **Schema Management**: Plain SQL migrations + `pg` (not Prisma).

---

## 6. Current Project Standings (Last Verified: 2026-12-01)
- **Workspace State**: Frontend migrated to **Next.js 15.5.29 App Router** + **Tailwind CSS v4** (`src/app/`, `src/views/`, `src/components/AppShell.jsx`, `src/styles.css`, `postcss.config.mjs`, `next.config.mjs`); Express + Postgres `backend/` remains intact (only updated default `CORS_ORIGINS` / docs to include `http://localhost:3000`).
- **Frontend Dependencies & Build**: Root `npm install` completed (`node_modules/` present) and `npm run build` (`next build`) succeeded with `0` errors (`15/15` static pages generated, `.next/` built, compiled Tailwind CSS chunk `98,747` bytes).
- **Frontend Smoke Checks**: Verified HTTP `200` on Next.js routes, `/models/avocado.glb`, compiled Tailwind CSS bundle (`var(--f-display)`, `--color-cream`, `html.hi`, `nav-on-dark`, `pcard-emoji`, `orbit-stage`, `list-style-type: decimal`, `data-label`, keyframes, responsive media queries, and JSX utilities), and `/api/bootstrap` rewrite forwarding to `:4000` (using a temporary mock API). Live Chrome DevTools verification could not run because Chrome remote debugging (`DevToolsActivePort`) was unavailable on the machine.
- **Backend / Database**: `backend/node_modules/` is installed (`npm install` run by user); Docker Desktop / PostgreSQL is not running locally (`ECONNREFUSED` on `:5432`), `.env` and `backend/.env` do not exist yet, so backend migrations, seeding, and `backend/tests/` (`npm test`) have not been executed yet.
- **Git Status**: Initialized Git repository on `main` (`origin`: `https://github.com/isssaac0/prakriti-NextJs.git`). Initial commit `560a646` (`100` files) pushed to `origin/main`. `.gitignore` excludes `GEMINI.md`, `AGENTS.md`, `.project-memory/`, `.agents/`, `.next/`, `out/`, `next-env.d.ts`, `node_modules/`, `backend/node_modules/`, `.env*`, and `dist/`.

---

## 7. Maintenance Protocol for Future Sessions
- **Always read** `.project-memory/PROJECT_STANDINGS.md` if you need detailed API endpoints, DB table schemas, demo credentials, or historical session logs.
- **After completing tasks** (installing deps, running DB/tests, fixing bugs, adding features, deploying), update **Section 6 (Current Project Standings)** above and append a dated entry to `.project-memory/PROJECT_STANDINGS.md`.
- **Keep `GEMINI.md` under 24 KB** so Antigravity always injects it in full.
