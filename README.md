# Prakriti — Organic Food Marketplace

Bilingual (English / हिन्दी) farm-to-doorstep organic food marketplace for the Indian market, built with **Next.js 15 (App Router)**, **Tailwind CSS v4**, and an **Express 5 + PostgreSQL** backend.

## Architecture
- **Frontend (`src/`)**: Next.js 15 App Router (`src/app/`), client views (`src/views/`), interactive 3D/motion components (`src/components/`), Tailwind CSS v4 (`src/styles.css`, `postcss.config.mjs`), Zustand (`src/store.js`), and `/api/*` rewrite proxying (`next.config.mjs`).
- **Backend (`backend/`)**: Express 5 + PostgreSQL modular monolith (`pg`, `zod`, `jsonwebtoken`, `bcryptjs`, `razorpay`, `cloudinary`, `multer`, `helmet`, `cors`) with SQL migrations (`backend/migrations/`), seed data (`backend/seed/`), and Vitest + Supertest integration tests (`backend/tests/`).
- **3D & Design**: Blender produce generator (`blender/generate_produce.py`), CC0 scanned model (`public/models/avocado.glb`), and Figma design tokens (`figma/DESIGN_SYSTEM.md`).

## Run Locally

### 1. Backend (PostgreSQL + Express API on `:4000`)
Start PostgreSQL (for example with Docker):
```bash
docker run -d --name prakriti-pg -e POSTGRES_USER=prk -e POSTGRES_PASSWORD=prk -e POSTGRES_DB=prakriti_dev -p 5432:5432 postgres:16-alpine
```

Then install dependencies, migrate, seed, and start the API (`cd backend`):
```bash
cd backend
npm install
npm run migrate
npm run seed
npm run dev
```
> By default in development, the API connects to `postgres://prk:prk@localhost:5432/prakriti_dev` and seeds catalog data + demo accounts (default password `Demo@1234`, enabled when `ENABLE_DEMO` is not `false`). See [backend/README.md](backend/README.md) and [backend/.env.example](backend/.env.example) for environment variables, Razorpay keys, and production Docker setup.

### 2. Frontend (Next.js App Router on `:3000`)
From the repository root:
```bash
npm install
npm run dev        # http://localhost:3000 (rewrites /api/* to http://localhost:4000)
npm run build      # production Next.js build in .next/
npm run start      # production Next.js server
```
Needs internet on first load for Google Fonts (falls back to system fonts offline).

## Technologies & Where Each Lives
| Technology | Where |
|---|---|
| Next.js 15 | App Router routes (`src/app/**/page.jsx`), root layout (`src/app/layout.jsx`), `/api/*` rewrite proxy (`next.config.mjs`) |
| Tailwind CSS v4 | Design tokens, `@theme`, `@layer base`, and `@layer components` (`src/styles.css`, `postcss.config.mjs`) |
| Express + PostgreSQL | Modular API, authoritative pricing, transactional inventory, payments, clubs/Vault, subscriptions, rewards (`backend/src/`) |
| GSAP | Preloader, word reveals, counters, reward wheel, magnetic buttons, confetti (`src/components/*`, `src/views/*`) |
| ScrollTrigger | Pinned horizontal "farm to doorstep" journey, scrubbed manifesto, parallax, Orbit showcase, reveal-on-scroll (`Home.jsx`, `Orbit.jsx`, `ui.jsx`) |
| Three.js | Hero scene with procedural PBR produce + scanned avocado GLB (`HeroScene.jsx`) and India delivery globe (`EcoGlobe.jsx`) |
| WebGL | Custom GLSL fragment shader (domain-warped fbm organic gradient, mouse-reactive) hero background; globe atmosphere shader |
| Lenis | Smooth scrolling synced to ScrollTrigger (`src/components/AppShell.jsx`) |
| Blender | `blender/generate_produce.py` builds six produce models and exports `.glb` to `public/models/`. `HeroScene.jsx` renders procedural PBR equivalents plus `public/models/avocado.glb`. |
| Figma | `figma/DESIGN_SYSTEM.md` — tokens, type, components, frame list, motion spec |
| Framer Motion | Page curtain, menu overlay, cart drawer, layout-animated grids, payment modal, charts, timeline |

## Key Features
1. **Bilingual UI**: English / हिन्दी (`EN` / `हिं`) toggle in the navbar (`src/i18n.js`, `src/data/hi.js`).
2. **Dual Buying Modes**: Every product with a farmer offer supports *From the retailer* (any quantity, 24–48h) and *Directly from the farmer* (lower price, MOQ enforced, 3–7 days farm shipping) on `/shop` and `/product/[id]`.
3. **Eco Impact & Calculator (`/eco`)**: Live plastic-avoided counter, packaging swaps, and annual impact calculator.
4. **Rewards, Eco Quiz & Challenges (`/rewards`)**: Server-authoritative reward wheel (unlocked by ₹1,000+ orders), 5-question Eco Quiz, verifiable Green Challenges, and points-to-coupon redemption.
5. **The Prakriti Journal (`/journal`, `/journal/[id]`)**: Long-form essays with reading progress indicator and table of contents.
6. **Four Role-Gated Dashboards (`/auth`, `/admin-login` → `/dashboard`)**: Customer, Seller, Farmer (*Harvests & Direct Offers*, *Direct Orders*, *Wholesale Requests*), and Admin (approvals, catalog, orders, coupons, analytics). Buying routes are guarded for customer accounts (`<Gate>`).
7. **Seller & Farmer Public Profiles (`/seller/[id]`, `/farmer/[id]`)**: Rating distribution and verified-buyer reviews (restricted to customers with delivered orders).
8. **Razorpay & Demo Gateway (`/checkout`)**: Server-created Razorpay Checkout orders with HMAC verification & webhook idempotency, plus built-in demo QR checkout (`<FakePay />`) in dev when Razorpay keys are unset.
9. **Food Clubs & Vault (`/clubs`)**: Group-buying pools with concurrency-safe slot reservations, automatic deadline settlement, Vault credits for unfilled clubs, and original-method refunds.
10. **Recipe Finder (`/recipes`)**: Search by dish, category, or pantry ingredients and add missing organic ingredients to cart.
11. **Subscription Baskets (`/subscribe`)**: Daily / alternate-day / weekly essentials with pause, resume, cancel, and instalment management.
12. **Coupons & 7-Stage Order Tracking**: Server-validated promo codes, admin coupon generator, and per-item 7-stage fulfillment timeline.

## Demo Walkthrough
1. Open `/` → scroll through the 3D hero, pinned journey, Orbit showcase, and Eco globe; toggle **हिं**.
2. Go to `/auth` → click a **Demo** role login (`Customer` uses `aarav@example.in`, password `Demo@1234` in dev).
3. In `/shop`, switch between **Buy from retailers** and **Buy directly from farmers**, add items (≥ ₹1,000), apply `FARM20`, and complete `/checkout` (Cash on Delivery or Demo QR).
4. Visit `/rewards` to spin the wheel, take the Eco Quiz, and claim challenges; track orders in `/dashboard`.
5. Try `/clubs` (join a club or test Vault/refund flows) and sign in via `/auth` or `/admin-login` as Seller (`kheti@example.in`), Farmer (`gurmeet@example.in`), or Admin (`admin@prakriti.in`) to explore each dashboard.
