# Prakriti — Detailed Project Reference & Standings Log

This file lives inside `.project-memory/` (gitignored via `.gitignore`) and complements `GEMINI.md` with detailed reference tables and chronological session standings.

---

## 1. Detailed Database Schema (`backend/migrations/`)

### `001_init.sql`
- **Identity & Auth**: `users` (`id` UUID, `role` ENUM `CUSTOMER|SELLER|FARMER|ADMIN`, `status` `active|pending|suspended`), `addresses`, `password_reset_tokens`, `email_verification_tokens`.
- **Catalog & Profiles**: `categories`, `seller_profiles`, `farmer_profiles`, `products`, `product_images`, `product_certifications`, `farmer_offers`, `harvests`, `buyer_requests`.
- **Cart & Coupons**: `carts`, `cart_items`, `coupons`, `coupon_redemptions`.
- **Orders & Settlements**: `orders`, `order_items` (`stage` 0..6), `order_status_history`, `seller_settlements` (8% commission).
- **Payments & Refunds**: `payments` (`purpose`: `ORDER|CLUB|SUBSCRIPTION`), `payment_events` (webhook deduplication), `refunds`.
- **Engagement**: `food_clubs`, `club_memberships` (partial unique live index), `club_transactions` (Vault ledger), `subscriptions`, `subscription_items`, `subscription_payments`, `user_rewards`, `reward_transactions`, `challenges`, `challenge_claims`, `reviews`, `eco_contributions`.
- **Admin & Settings**: `admin_logs`, `platform_settings` (`commission_pct=8`, `free_shipping_min=499`, `shipping_fee=49`).

### Incremental Migrations
- `002_product_rating.sql`: Adds `products.rating NUMERIC(2,1) NOT NULL DEFAULT 0`.
- `003_request_stage.sql`: Adds `buyer_requests.stage INT NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 6)`.

---

## 2. Backend API Surface (`/api/*`)
- **Health**: `GET /api/health`
- **Auth & Users**: `POST /api/auth/{register,login,demo-login,forgot-password,reset-password,verify-email}`, `GET /api/auth/me`, `PATCH /api/users/me`, `GET/POST /api/users/me/addresses`, `DELETE /api/users/me/addresses/:id`.
- **Catalog & Farmers**: `GET /api/{bootstrap,products,products/:id,categories,sellers,farmers}`, `POST/PATCH/DELETE /api/products`, `POST /api/products/:id/images` (Cloudinary), `GET/POST /api/farmers/me/harvests`, `GET /api/farmers/me/offers`, `PUT /api/farmers/me/offers/:pid`, `GET /api/farmers/me/requests`, `POST /api/farmers/requests/:id/advance`, `PATCH /api/farmers/requests/:id`.
- **Cart & Coupons**: `GET/PUT /api/cart`, `POST /api/cart/quote`, `GET /api/coupons`, `POST /api/coupons/validate`.
- **Orders, Payments & Refunds**: `POST/GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/advance`, `POST /api/orders/:id/items/:itemId/advance`, `POST /api/orders/:id/cancel`, `POST /api/payments/{verify,demo-resolve,webhook}`, `POST /api/payments/:rzOrderId/cancel`, `GET /api/payments`, `GET/POST /api/refunds`.
- **Engagement**: `GET/POST /api/clubs`, `POST /api/clubs/:id/join`, `GET /api/clubs/me/memberships`, `POST /api/clubs/memberships/:id/refund`, `POST /api/clubs/:id/dev/fast-forward`, `GET/POST /api/subscriptions`, `POST /api/subscriptions/:id/{pay-next,pause,resume,cancel}`, `GET /api/rewards/me`, `POST /api/rewards/{spin,quiz,redeem}`, `POST /api/rewards/challenges/:id/claim`, `POST /api/rewards/dev/grant-spin`, `GET/POST /api/reviews`, `GET /api/eco/me`.
- **Admin**: `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET/POST /api/admin/coupons`, `PATCH /api/admin/coupons/:code/toggle`, `GET /api/admin/{analytics,settlements,logs}`.

---

## 3. Demo Accounts & Seed Data (`backend/seed/seed-data.json`)
Default dev password: `Demo@1234` (`ENABLE_DEMO !== 'false'`, never in production).
- **Customer**: `aarav@example.in` (`u-demo`, Aarav Sharma, Jalandhar)
- **Seller**: `kheti@example.in` (`s1`, Kheti Naturals / Harpreet Kaur)
- **Farmer**: `gurmeet@example.in` (`f1`, Gurmeet Singh, Phagwara)
- **Admin**: `admin@prakriti.in` (Prakriti Admin, `/admin-login`)
- **Additional seeded accounts**: `himalayan@example.in` (`s2`), `coorg@example.in` (`s6`, pending), `lakshmi@example.in` (`f2`), `pema@example.in` (`f4`, pending), plus additional customers (`priya.n@example.in`, `rohan.d@example.in`, `sneha.k@example.in`, `gurpreet@example.in`, `anil.v@example.in` suspended).
- **Catalog**: 8 categories, 8 sellers, 8 farmers, 39 products, 22 farmer-direct offers, 5 public coupons (`WELCOME10`, `ORGANIC100`, `FARM20`, `FREESHIP`, `DIWALI25` inactive), food clubs, harvests, buyer requests, reviews.

---

## 4. Test Suite Coverage (`backend/tests/`)
- `auth.test.js` (9 tests): registration, duplicate email, password validation, admin self-reg blocked, login/role checks, protected routes, strict profile update, password reset once, suspended lockout.
- `catalog.test.js` (5 tests): list/filter/details, seller ownership, customer blocked & admin feature, validation, farmer offer isolation.
- `orders.test.js` (11 tests): server pricing, cart persistence, invalid qty/unknown product, insufficient stock, COD checkout, multi-seller split & scoped views, farmer MOQ/stock, concurrent checkout non-oversell, server coupon rules, customer-only ordering, COD delivery settlement + rewards.
- `payments.test.js` (9 tests): server-side gateway order amount, HMAC verify idempotency, bad signature rejection, cross-user verify blocked, failed/dismissed payment cancellation + stock restore, webhook signature/settlement/dedupe/amount mismatch/failure, refund & shipped-order cancel block, gateway-down cleanup.
- `engage.test.js` (17 tests): Food Clubs (join, concurrency, active refund, expired fail -> Vault -> refund, filled -> successful, failed payment frees slot, seller blocked), Rewards (server quiz, wheel spin requirement, concurrent spin once, verified challenges, 200-pt redeem, private wheel coupons, verified-buyer reviews), Subscriptions (server pricing, transitions, isolation, `pay-next`).
- `frontend-store.test.js` (10 tests): Real `src/store.js` Zustand store wired to real Express + Postgres (bootstrap, auth/demo login, COD order, server coupons, online payment success/failure, club join, quiz/wheel/sub, seller stock/orders, admin users & logout cleanup).

---

## 5. Chronological Standings Log

### [2026-12-01] Initial Full Project Scan & Memory Setup
- **Scanned**: All frontend (`src/`), backend (`backend/`), SQL migrations, tests, `blender/generate_produce.py`, `figma/DESIGN_SYSTEM.md`, and root/backend configs.
- **Verified Environment**:
  - Node `v24.20.0`, npm `12.2.3`, `docker.exe` present; no `psql` CLI found.
  - `node_modules/` and `backend/node_modules/` not installed yet; `dist/` not built yet; `.env` and `backend/.env` not created yet.
  - Workspace is not a Git repository yet (`.git/` absent).
- **Created**:
  - `GEMINI.md` (workspace auto-loaded context & standings).
  - `.project-memory/PROJECT_STANDINGS.md` (this detailed reference & log).
  - `.gitignore` (excludes `GEMINI.md`, `AGENTS.md`, `.project-memory/`, `.agents/`, `.agent/`, `node_modules/`, `backend/node_modules/`, `dist/`, `.env`, `backend/.env`, logs, OS files).

### [2026-12-01] Frontend Migration: React + Vite → Next.js 15 App Router
- **Goal**: Switch the frontend stack from React 18 + Vite + `react-router-dom` (`HashRouter`) to Next.js 15 App Router while keeping `backend/` Express + PostgreSQL intact.
- **Changes Applied**:
  - Updated `package.json`: replaced `vite`, `@vitejs/plugin-react`, `react-router-dom` with `next@^15.5.29`; updated scripts to `next dev`, `next build`, `next start`.
  - Added `next.config.mjs`: configures `/api/:path*` rewrites to `API_PROXY_TARGET` / `NEXT_PUBLIC_PROXY_TARGET` / `http://localhost:4000` (when `NEXT_PUBLIC_API_URL` is not an absolute `http(s)://` URL).
  - Updated `.env.example` (`NEXT_PUBLIC_API_URL`, `API_PROXY_TARGET`) and `.gitignore` (added `.next/`, `out/`, `next-env.d.ts`).
  - Added `src/app/layout.jsx`, `src/app/page.jsx`, `src/app/not-found.jsx`, and route wrappers under `src/app/` (`/shop`, `/product/[id]`, `/seller/[id]`, `/farmer/[id]`, `/checkout`, `/clubs`, `/recipes`, `/subscribe`, `/journal`, `/journal/[id]`, `/eco`, `/rewards`, `/auth`, `/admin-login`, `/dashboard`).
  - Created `src/components/AppShell.jsx` (replaces `src/App.jsx` shell with `ReadyContext`, Lenis+GSAP ticker, `useStore.persist.rehydrate()`, `bootstrap()`, 10s polling, `<Gate>`, `<ErrorBoundary>`, `<Preloader>`, `<Nav>`, `<CartDrawer>`, `<Toast>`, `<FakePay>`, `<Curtain>`, `<Footer>`).
  - Migrated all page views from `src/pages/*` to `src/views/*` with `'use client'`, `next/link`, `next/navigation`, hydration-safe auth redirects (`Dashboard`, `Checkout`, `AdminLogin`), and `<Suspense>` boundaries around `useSearchParams()` routes (`Shop`, `Auth`).
  - Updated `src/api.js` (`process.env.NEXT_PUBLIC_API_URL || '/api'`), `src/store.js` (`hydrated`, `skipHydration: true`, deterministic `useNow` initial epoch), `src/components/ui.jsx` (`useIsoLayout`, `next/link`, guarded `gsap.registerPlugin`), `src/components/Chrome.jsx` (`usePathname`, `useRouter`, async `applyCoupon` fix in `CartDrawer`, session preloader check), `src/components/Orbit.jsx`, `src/components/HeroScene.jsx` (`/models/avocado.glb`), `src/components/EcoGlobe.jsx`, `src/components/FakePay.jsx`, `src/components/Autopay.jsx`, `src/i18n.js`.
  - Removed obsolete Vite entrypoints: `src/pages/`, `src/App.jsx`, `src/main.jsx`, `index.html`, `vite.config.js`.
  - Minimal backend alignment: added `http://localhost:3000` to default `CORS_ORIGINS` in `backend/src/config.js` and updated port/env docs in `backend/docker-compose.yml`, `README.md`, and `backend/README.md`.
- **Verification**:
  - `npm install` completed (`added 30 packages`).
  - `npm run build` (`next build`) passed (`0` errors, `15/15` static pages generated).
  - `next start` smoke checks returned HTTP `200` on all 16 routes, `/models/avocado.glb`, compiled CSS chunk, and `/api/bootstrap` rewrite forwarding to `:4000` (with temporary mock API).
  - Zero remaining references to `react-router-dom`, `import.meta.env`, `VITE_`, `<Link to=`, `NavLink`, `useNavigate`, `useLocation`, or `<Navigate` in `src/`.
  - Live Chrome DevTools verification could not run (`DevToolsActivePort` missing); backend Vitest suite (`backend/tests/`) was not run because Docker/PostgreSQL is not running locally and `backend/node_modules/` is not installed.

### [2026-12-01] Styling Migration: Plain CSS → Tailwind CSS v4
- **Goal**: Convert `src/styles.css` from plain CSS to Tailwind CSS while preserving exact visuals, responsive breakpoints, GSAP/ScrollTrigger class hooks, 3D card tilt variables, Orbit pack geometry, and bilingual (`html.hi`) font switching.
- **Changes Applied**:
  - Installed `tailwindcss@4.3.5` and `@tailwindcss/postcss@4.3.5` as devDependencies in `package.json`.
  - Created `postcss.config.mjs` configured with `@tailwindcss/postcss`.
  - Rewrote `src/styles.css` using `@import "tailwindcss";`, `@theme` color/shadow/radius tokens (`cream`, `paper`, `ink`, `forest`, `deep`, `moss`, `sage`, `sun`, `chili`, `plum`, `line`, `brand`, `card`), `@theme inline` runtime font bindings (`--f-display`, `--f-body`, `--f-mono`), `@layer base` element defaults (preserving `cursor-pointer` on `button`, form controls, tables, and `html.hi` overrides), and `@layer components` using `@apply` utilities alongside custom gradients/keyframes/3D properties (including restoring `list-decimal` on `.steps` and `.toc ol` against Tailwind Preflight).
  - Updated static layout utility styles in `src/components/AppShell.jsx` (`PageFallback`) and `src/views/AdminLogin.jsx` to Tailwind utility classes.
- **Verification**:
  - `npm run build` (`next build`) succeeded (`0` errors, `15/15` static pages generated, compiled CSS `98,747` bytes).
  - Verified compiled CSS contains `--color-cream`, `var(--f-display)`, `html.hi`, `nav-on-dark`, `pcard-emoji`, `orbit-stage`, `list-style-type: decimal`, `data-label`, keyframes (`mq`, `spin`), `@media (max-width: 640px)`, and scanned JSX utilities (`60vh`, `place-items-center`, `justify-center`).
  - Verified `next start` serves HTTP `200` on tested routes (`/`, `/shop`, `/product/tomato`, `/clubs`, `/recipes`, `/dashboard`) and the compiled Tailwind CSS stylesheet.

### [2026-12-01] Git Initialization, README Update & GitHub Push
- **Updated**: `README.md` with Next.js 15 App Router, Tailwind CSS v4, Express 5 + PostgreSQL architecture, local setup instructions, technology map, and feature walkthrough.
- **Security & Ignore Verification**: Verified `.gitignore` blocks `GEMINI.md`, `.project-memory/`, `node_modules/`, `backend/node_modules/`, `.next/`, `.env*`, and build artifacts (`git check-ignore -v` confirmed); scanned repo for live secrets/keys (none found).
- **Committed & Pushed**: Initialized `main` branch, added `origin` (`https://github.com/isssaac0/prakriti-NextJs.git`), committed `100` files (`560a646`: `Initial commit: Prakriti organic food marketplace (Next.js, Tailwind CSS, Express & PostgreSQL)`), and pushed to `origin/main`.
