# Prakriti backend

Express + PostgreSQL modular monolith. JWT/bcrypt auth, Zod validation, Razorpay payments, transactional inventory.

## Run locally
```bash
cd backend && cp .env.example .env     # for dev you only need DATABASE_URL (default postgres://prk:prk@localhost:5432/prakriti_dev)
npm install
npm run migrate                         # applies migrations/*.sql
npm run seed                            # catalogue + (dev only) demo accounts, password Demo@1234
npm run dev                             # API on :4000
cd .. && npm install && npm run dev     # Next.js frontend on :3000, /api rewritten to :4000
npm test                                # needs a Postgres reachable via TEST_DATABASE_URL (default postgres://prk:prk@localhost:5432/prakriti_test); it wipes that DB
```
Demo logins (dev only, `ENABLE_DEMO` ≠ false, never in production): aarav@example.in (customer), kheti@example.in (seller s1), gurmeet@example.in (farmer f1), admin@prakriti.in (admin).
Production seed: `NODE_ENV=production npm run seed` loads catalogue only — no demo users. Create the first admin directly in SQL (`UPDATE users SET role='ADMIN' WHERE email=...` after registering).

## Production
`docker compose up --build` (set `JWT_SECRET` etc.). Run the Next.js frontend (`npm run build && npm run start`) with `NEXT_PUBLIC_API_URL` pointing at the API (or `API_PROXY_TARGET` for server-side `/api` rewrites). Configure the Razorpay webhook to `POST https://<api>/api/payments/webhook`.

## Conventions
Success `{ok:true,data}` · failure `{ok:false,error:{message,code}}` · amounts in ₹ (NUMERIC(12,2)); Razorpay amounts in paise · auth `Authorization: Bearer <jwt>`; role/status are read from the DB on every request.

## API
| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register` `/login` `/forgot-password` `/reset-password` `/verify-email` · `GET /auth/me` · `POST /auth/demo-login` (dev only) |
| Users | `PATCH /users/me` · `GET/POST/DELETE /users/me/addresses` |
| Catalogue | `GET /bootstrap` `/products` `/products/:id` `/categories` `/sellers` `/farmers` · `POST/PATCH/DELETE /products` (seller own / admin) · `POST /products/:id/images` (Cloudinary) |
| Farmers | `GET/POST /farmers/me/harvests` · `GET /farmers/me/offers` · `PUT /farmers/me/offers/:pid` · `GET /farmers/me/requests` · `PATCH /farmers/requests/:id` |
| Cart/coupons | `GET/PUT /cart` · `POST /cart/quote` · `GET /coupons` · `POST /coupons/validate` |
| Orders | `POST /orders` (COD or ONLINE) · `GET /orders` (role-scoped) · `GET /orders/:id` · `POST /orders/:id/advance` · `POST /orders/:id/items/:itemId/advance` (seller/farmer own items, admin) · `POST /orders/:id/cancel` |
| Payments | `POST /payments/verify` · `POST /payments/:rzOrderId/cancel` · `POST /payments/webhook` · `GET /payments` · `GET/POST /refunds` (POST admin) |
| Clubs | `GET /clubs` · `POST /clubs` · `POST /clubs/:id/join` · `GET /clubs/me/memberships` · `POST /clubs/memberships/:id/refund` |
| Subscriptions | `GET/POST /subscriptions` · `POST /subscriptions/:id/pause\|resume\|cancel\|pay-next` |
| Rewards | `GET /rewards/me` · `POST /rewards/spin` `/quiz` `/redeem` `/challenges/:id/claim` |
| Reviews / Eco | `GET /reviews/:targetId` · `POST /reviews` (verified buyers) · `GET /eco/me` |
| Admin | `GET /admin/users` · `PATCH /admin/users/:id/status` · `GET/POST /admin/coupons` · `PATCH /admin/coupons/:code/toggle` · `GET /admin/analytics` `/settlements` `/logs` |

## Design notes
* **Prices/totals/coupons are computed only in `src/pricing.js` + `services/orders.js` from DB values.** The browser's numbers are ignored.
* **Inventory**: `SELECT … FOR UPDATE` (sorted) inside one transaction, stock is deducted at order creation and restored on payment failure/abandonment (30 min job) or cancellation. Tested with concurrent checkouts.
* **Payments**: order created server-side → Razorpay Checkout → `/payments/verify` (HMAC) and/or webhook (HMAC, event-id de-duplicated, amount checked). `settlePaid` is idempotent. Money arriving for an already-cancelled order is auto-refunded.
* **Clubs**: row lock per club, unique partial index prevents duplicate membership; deadline job → SUCCESSFUL or FAILED + Vault credit; refunds go through Razorpay.
* **Rewards**: points/spins only change via ledgered, de-duplicated server events; wheel and quiz are decided by the server.

## Known limits (be honest with users)
1. **Automatic recurring debit is NOT implemented.** Subscriptions collect the first monthly instalment via Razorpay; later instalments are paid with `POST /subscriptions/:id/pay-next`. True auto-debit needs Razorpay Subscriptions/e-mandate enabled on your account (plans + `subscription.charged` webhook).
2. No e-mail sender is wired: verification/reset tokens are created but only returned in non-production responses. Plug an SMTP/provider in `routes/auth.js`.
3. Seller settlements are recorded (`seller_settlements`, 8% commission) but payouts are not executed.
4. ORM: the schema is plain SQL migrations + `pg` (see handoff note) — not Prisma.
