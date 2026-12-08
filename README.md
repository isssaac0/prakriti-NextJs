# Prakriti (प्रकृति) — Farm-Direct Organic Marketplace

A bilingual (**English / हिन्दी**) farm-direct organic food marketplace for India, connecting buyers directly with verified farmers and organic sellers.

**Live Website:** https://prakriti-orpin.vercel.app/

## Features
- **Two Buying Modes:** Shop retail quantities or buy **directly from farmers** at bulk farm-gate pricing with MOQ (Minimum Order Quantity).
- **Neighbourhood Food Clubs & Vault:** Pool orders with nearby neighbours to meet a farmer's bulk MOQ before a custom deadline; unfilled clubs automatically credit members' Vault for easy refunds.
- **Role-Based Dashboards:** Dedicated workflows for **Customers** (orders, 7-stage tracking, subscriptions, Vault, rewards), **Farmers** (harvests, MOQ direct offers, direct orders, wholesale requests, settlements), **Sellers**, and **Admins**.
- **Email OTP Verification & Payments:** 6-digit email OTP verification on registration via EmailJS, and online checkout/refunds powered by Razorpay.
- **Pan-India Location Picker & Bilingual UI:** Interactive OpenStreetMap/Leaflet location selection across Indian states/UTs and full `EN` / `हिन्दी` switching.
- **Eco Impact & Rewards:** Plastic-avoidance tracking, eco calculator, green points, eco quiz, and reward wheel.

## Tech Stack
- **Frontend:** Next.js 14 (App Router), React 18, Zustand, Three.js / WebGL, GSAP + ScrollTrigger, Lenis, Framer Motion, Leaflet
- **Backend:** Node.js, Express 5, PostgreSQL, Zod, JWT, bcryptjs, Razorpay, EmailJS

## Local Setup

### 1. Frontend
```bash
npm install
npm run dev      # http://localhost:3000  (/api is rewritten to http://localhost:4000)
npm run build    # production build in .next/
npm start        # serve the production build
```

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env   # configure your local environment variables
npm run migrate
npm run seed
npm run dev            # http://localhost:4000
```


## Frontend env
`NEXT_PUBLIC_API_URL` — full API URL in production (empty in dev). `API_PROXY_TARGET` — optional override for the dev `/api` rewrite.
Routes are real paths now (`/shop`, `/product/:id`, …); old `#/shop` links redirect automatically. Deploy on Vercel as a Next.js project (no rewrites file needed).
