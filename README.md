# Prakriti — Organic Food Marketplace (Capstone)

Awwwards-style, bilingual (English / हिन्दी) organic marketplace for the Indian market.

## Run
```bash
npm install
npm run dev        # http://localhost:3000 (Next.js App Router + Tailwind CSS v4, proxies /api to :4000)
npm run build      # production build in .next/
npm run start      # serve built Next.js app on :3000
```
Needs internet on first load for Google Fonts (`next/font/google`) and OpenStreetMap tiles/Nominatim (falls back cleanly offline).

## Mandatory technologies — where each lives
| Technology | Where |
|---|---|
| GSAP | preloader, word reveals, counters, wheel, magnetic buttons, confetti (`src/components/*`, `src/views/*`) |
| ScrollTrigger | pinned horizontal "farm to doorstep" journey, scrubbed manifesto, parallax, reveal-on-scroll (`src/views/Home.jsx`, `src/components/ui.jsx`) |
| Three.js | hero scene with 3D tomato/orange/carrot/chilli/brinjal/leaves (`src/components/HeroScene.jsx`) + India delivery globe (`src/components/EcoGlobe.jsx`) |
| WebGL | custom GLSL fragment shader (domain-warped fbm organic gradient, mouse-reactive) as hero background; globe atmosphere shader |
| Lenis | smooth scrolling synced to ScrollTrigger (`src/components/AppShell.jsx`) |
| Next.js 15 + Tailwind v4 | App Router routes (`src/app/`), client views (`src/views/`), `@theme` / `@layer` utilities (`src/styles.css`), `/api/*` proxy rewrite (`next.config.mjs`) |
| Leaflet / OpenStreetMap | India-bounded interactive map & GPS reverse-geocoding picker (`src/components/LocationPicker.jsx`) |
| Blender | `blender/generate_produce.py` builds the six models and exports `.glb` to `public/models/` (run with Blender). The site renders procedural Three.js equivalents of the same shapes so it works without the exported files. |
| Figma | `figma/DESIGN_SYSTEM.md` — tokens, type, components, frame list, motion spec |
| Framer Motion | page curtain, menu, cart drawer, layout-animated grids, payment modal, charts, timeline |

## The 12 features
1 Multi-language (EN/HI toggle in nav) · 2 Eco packaging section + live plastic counter + calculator (`/eco`) ·
3 Reward wheel (unlocked by ₹1,000+ orders), eco quiz, challenges (`/rewards`) · 4 Journal & articles (`/journal`) ·
5 Four roles with dashboards (`/auth` → `/dashboard`) · 6 Seller ratings & verified-buyer reviews (`/seller/s1`) ·
7 Razorpay-style dummy gateway with success/failure (`/checkout`) · 8 Food Clubs (`/clubs`) · 9 Recipe finder (`/recipes`) ·
10 Subscription basket, pause/cancel (`/subscribe`) · 11 Coupons (checkout + admin generator) · 12 7-stage live order tracking (customer dashboard).

## Demo script (5 minutes)
1. Home → scroll (hero 3D, pinned journey, eco globe). Toggle **हिं**.
2. `/auth` → "Instant demo login as Customer".
3. Shop → add ghee + honey + tomatoes (≥ ₹1,000) → cart → coupon `FARM20` → Checkout → pay (try the failure scenario first, retry, then success).
4. Order placed → "Spin now" → Reward Wheel. Dashboard → watch the order tracker advance (or "Simulate next stage").
5. Dashboard → Rate seller (after Delivered). Clubs → join "Alphonso Dozen Drop" to unlock the price.
6. Sign out → login as Seller / Farmer / Admin and show each dashboard (Admin → Coupons → generate one).

Demo logins need no password. Test card for the gateway: `4111 1111 1111 1111`, any future expiry, CVV 123 ("Fill test card" button).
All data (users, orders, payments) is simulated and stored in the browser's localStorage; Dashboard → "Reset demo data" restores the seed.

## v1.1 additions
- **Two buying modes** — every product with a farmer offer has *From the retailer* (any quantity, 24–48 h) and *Directly from the farmer* (lower price, **MOQ**, ships from the farm in 3–7 days). Choose on the product page (`/product/:id`) or switch the whole shop with the toggle on `/shop`. Cart and checkout enforce the MOQ (quantity cannot drop below it), tag each line as Retailer / Farmer-direct, and orders carry the mode through to tracking.
- **Farmers manage it** — Farmer dashboard → *Harvests & Direct Offers*: set price, MOQ and live/paused per product; *Direct Orders* shows customer orders to ship.
- **Ratings visible to everyone** — rating chip on every product card, cart line, checkout line and order; public profiles for sellers (`/seller/s1`) and farmers (`/farmer/f1`); seller & farmer dashboards show a rating banner with distribution plus the public-profile link. Customers can review a farmer or seller after a *Delivered* order (demo customer has a delivered farmer-direct order from Gurmeet Singh).
- **Orbit section** on Home — pinned, scroll-driven: product name in the centre, two counter-rotating rings of packets.
- Hero rebuilt (clean 3D produce, text kept in frame) and scroll performance tuned.

## v1.2
- **Role-based UI**: customers/guests get the full marketplace. Sellers, farmers and admins see only Dashboard, Journal and Eco Impact — no cart, shop, Food Clubs, recipes, subscriptions or rewards (those routes show a "customer-only" page).
- Orbit section rebuilt with exact trigonometric placement and a much larger ring.
- Hero produce now uses generated PBR textures (skin, bumps, veins). The avocado is a real scanned model — "Avocado" by Microsoft (CC0, from KhronosGroup/glTF-Sample-Assets), resized to 768 px textures in `public/models/avocado.glb`.
