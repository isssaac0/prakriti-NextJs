import { Router } from 'express';
import express from 'express';
import { z } from 'zod';
import { q, tx } from '../db.js';
import { ah, ok, parse, HttpError, auth, role, normalizeIndiaState } from '../lib.js';
import { totals, checkCoupon } from '../pricing.js';
import { couponShape } from './catalog.js';
import * as orders from '../services/orders.js';
import * as pay from '../services/payments.js';
import { verifyWebhookSignature } from '../services/razorpay.js';

const Line = z.object({ pid: z.string().max(40), qty: z.number().int().min(1).max(10000), mode: z.enum(['retail', 'farmer']).default('retail'), clubId: z.string().max(40).optional() });
const Lines = z.array(Line).min(1).max(60);

export const cart = Router(); cart.use(auth());
cart.get('/', ah(async (req, res) => {
  const c = (await q('SELECT coupon_code FROM carts WHERE user_id=$1', [req.user.id])).rows[0];
  const items = (await q('SELECT line_key,product_id,qty,mode,farmer_id,club_id FROM cart_items WHERE user_id=$1', [req.user.id])).rows;
  ok(res, { couponCode: c?.coupon_code || null, lines: items.map((i) => ({ key: i.line_key, pid: i.product_id, qty: i.qty, mode: i.mode, fid: i.farmer_id || undefined, clubId: i.club_id || undefined })) });
}));
cart.put('/', ah(async (req, res) => { // persistence only; prices are never stored, they are re-derived at checkout
  const b = parse(z.object({ lines: z.array(Line.extend({ key: z.string().max(80), fid: z.string().optional() })).max(60), couponCode: z.string().max(30).nullable().optional() }), req.body);
  const known = new Set((await q('SELECT id FROM products WHERE id = ANY($1)', [b.lines.map((l) => l.pid)])).rows.map((x) => x.id));
  await tx(async (c) => {
    await c.query('INSERT INTO carts(user_id,coupon_code) VALUES ($1,$2) ON CONFLICT (user_id) DO UPDATE SET coupon_code=$2, updated_at=now()', [req.user.id, b.couponCode || null]);
    await c.query('DELETE FROM cart_items WHERE user_id=$1', [req.user.id]);
    for (const l of b.lines.filter((x) => known.has(x.pid))) await c.query('INSERT INTO cart_items(user_id,line_key,product_id,qty,mode,farmer_id,club_id) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING', [req.user.id, l.key, l.pid, l.qty, l.mode, l.fid || null, l.clubId || null]);
  });
  ok(res, { saved: true });
}));

export const coupons = Router(); coupons.use(auth());
coupons.get('/', ah(async (req, res) => {
  const pub = (await q(
    `SELECT c.* FROM coupons c
     WHERE c.owner_user_id IS NULL
       AND c.active = TRUE
       AND (c.expires_at IS NULL OR c.expires_at > now())
       AND (c.usage_limit IS NULL OR c.uses < c.usage_limit)
       AND (
         c.per_user_limit = 0
         OR c.per_user_limit IS NULL
         OR (
           SELECT count(*)::int FROM coupon_redemptions r
           JOIN orders o ON o.id = r.order_id
           WHERE r.code = c.code AND r.user_id = $1 AND o.status <> 'CANCELLED'
         ) < c.per_user_limit
       )
     ORDER BY c.created_at`,
    [req.user.id],
  )).rows;
  const mine = (await q(
    `SELECT * FROM coupons
     WHERE owner_user_id=$1 AND active AND uses=0
       AND (expires_at IS NULL OR expires_at>now())
       AND (usage_limit IS NULL OR uses<usage_limit)
     ORDER BY created_at DESC`,
    [req.user.id],
  )).rows;
  ok(res, { coupons: [...pub, ...mine].map(couponShape), mine: mine.map((c) => c.code) });
}));
const subtotalOf = async (lines, userId) => { // authoritative subtotal from DB prices (matches createOrder)
  const ids = lines.map((l) => l.pid); const p = new Map((await q('SELECT id,price FROM products WHERE id = ANY($1) AND active', [ids])).rows.map((x) => [x.id, x.price]));
  const o = new Map((await q('SELECT product_id,price FROM farmer_offers WHERE product_id = ANY($1) AND active', [ids])).rows.map((x) => [x.product_id, x.price]));
  let s = 0;
  for (const l of lines) {
    let pr = l.mode === 'farmer' ? o.get(l.pid) : p.get(l.pid);
    if (l.mode !== 'farmer' && l.clubId) {
      const cl = (await q("SELECT f.price,f.product_id,m.status ms FROM food_clubs f JOIN club_memberships m ON m.club_id=f.id AND m.user_id=$2 WHERE f.id=$1", [l.clubId, userId])).rows[0];
      if (cl && cl.product_id === l.pid && cl.ms === 'confirmed') pr = cl.price;
    }
    if (pr == null) throw new HttpError(409, 'An item in your basket is no longer available', 'ITEM_GONE');
    s += pr * l.qty;
  }
  return s;
};
coupons.post('/validate', ah(async (req, res) => {
  const b = parse(z.object({ code: z.string().min(1).max(30), lines: Lines }), req.body);
  const sub = await subtotalOf(b.lines, req.user.id); const cp = await checkCoupon({ query: q }, b.code, req.user.id, sub);
  ok(res, { coupon: couponShape(cp), ...totals(sub, cp) });
}));
cart.post('/quote', ah(async (req, res) => { // reachable as POST /api/cart/quote
  const b = parse(z.object({ lines: Lines, couponCode: z.string().max(30).optional() }), req.body);
  const sub = await subtotalOf(b.lines, req.user.id); const cp = b.couponCode ? await checkCoupon({ query: q }, b.couponCode, req.user.id, sub) : null; ok(res, totals(sub, cp));
}));

export const ordersR = Router(); ordersR.use(auth());
const IndiaState = z.string().trim().min(2).transform((s, ctx) => {
  const norm = normalizeIndiaState(s);
  if (!norm) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Prakriti serves India only — select a valid Indian state or union territory' });
  return norm;
});
const Addr = z.object({ name: z.string().trim().min(2), phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'), line: z.string().trim().min(6), city: z.string().trim().min(2), state: IndiaState, pin: z.string().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian PIN code') });
ordersR.post('/', role('CUSTOMER'), ah(async (req, res) => {
  const b = parse(z.object({ lines: Lines, couponCode: z.string().max(30).nullable().optional(), address: Addr, method: z.enum(['COD', 'ONLINE']) }), req.body);
  const o = await orders.createOrder(req.user, { lines: b.lines, couponCode: b.couponCode, address: b.address, method: b.method });
  let payment = null;
  if (b.method === 'ONLINE') {
    try { payment = await pay.createPayment({ purpose: 'ORDER', refId: o.id, userId: req.user.id, amount: o.total }); }
    catch (e) { await tx((c) => orders.cancelOrder(c, o.id, 'Payment could not be started')); throw e; } // never leave stock reserved for an order that cannot be paid
  }
  ok(res, { order: (await orders.listOrders(req.user, o.id))[0], payment }, 201);
}));
ordersR.get('/', ah(async (req, res) => ok(res, await orders.listOrders(req.user))));
ordersR.get('/:id', ah(async (req, res) => {
  const [o] = await orders.listOrders(req.user, req.params.id); if (!o) throw new HttpError(404, 'Order not found', 'NOT_FOUND');
  const hist = (await q('SELECT stage,note,created_at FROM order_status_history WHERE order_id=$1 ORDER BY created_at', [o.id])).rows;
  ok(res, { ...o, history: hist });
}));
ordersR.post('/:id/items/:itemId/advance', role('SELLER', 'FARMER', 'ADMIN'), ah(async (req, res) => ok(res, await orders.advanceItem(req.user, req.params.id, req.params.itemId))));
ordersR.post('/:id/advance', role('SELLER', 'FARMER', 'ADMIN'), ah(async (req, res) => { // advance every item the caller is allowed to touch
  const [o] = await orders.listOrders(req.user, req.params.id); if (!o) throw new HttpError(404, 'Order not found', 'NOT_FOUND');
  const out = []; for (const i of o.items) if (i.stage < 6) out.push(await orders.advanceItem(req.user, o.id, i.id));
  ok(res, out);
}));
ordersR.post('/:id/cancel', role('CUSTOMER', 'ADMIN'), ah(async (req, res) => ok(res, await pay.refundOrder(req.user, req.params.id))));

export const payments = Router();
payments.post('/webhook', express.raw({ type: '*/*', limit: '1mb' }), ah(async (req, res) => {
  const raw = req.body instanceof Buffer ? req.body.toString('utf8') : '';
  if (!verifyWebhookSignature(raw, req.headers['x-razorpay-signature'])) throw new HttpError(400, 'Bad signature', 'BAD_SIGNATURE');
  const evt = JSON.parse(raw); const eid = req.headers['x-razorpay-event-id'] || `${evt.event}:${evt.payload?.payment?.entity?.id}`;
  const fresh = await q('INSERT INTO payment_events(event_id,type) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING event_id', [eid, evt.event]);
  if (!fresh.rowCount) return ok(res, { duplicate: true });
  const e = evt.payload?.payment?.entity;
  if (evt.event === 'payment.captured' || evt.event === 'order.paid') {
    const ent = e || evt.payload?.order?.entity; const rzOrder = e?.order_id || ent?.id;
    const row = (await q('SELECT amount FROM payments WHERE rz_order_id=$1', [rzOrder])).rows[0];
    if (row && (!e || Math.round(row.amount * 100) === e.amount)) await pay.settlePaid(rzOrder, e?.id || `evt_${eid}`, e?.method);
  } else if (evt.event === 'payment.failed' && e) await pay.settleFailed(e.order_id, e.error_description || 'Payment failed');
  ok(res, { received: true });
}));
payments.use(express.json());
payments.use(auth());
payments.post('/verify', ah(async (req, res) => {
  const b = parse(z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() }), req.body);
  ok(res, await pay.verifyAndSettle(req.user.id, b));
}));
payments.post('/demo-resolve', ah(async (req, res) => {
  const b = parse(z.object({ razorpay_order_id: z.string(), outcome: z.enum(['success', 'fail']) }), req.body);
  ok(res, await pay.demoResolve(req.user.id, b.razorpay_order_id, b.outcome));
}));
payments.post('/:rzOrderId/cancel', ah(async (req, res) => { // checkout dismissed / failed in the browser: release stock & slots (only transitions CREATED payments)
  const p = (await q('SELECT 1 FROM payments WHERE rz_order_id=$1 AND user_id=$2', [req.params.rzOrderId, req.user.id])).rows[0]; if (!p) throw new HttpError(404, 'Payment not found', 'NOT_FOUND');
  ok(res, { released: !(await pay.settleFailed(req.params.rzOrderId, req.body?.reason || 'Dismissed by customer')).already });
}));
payments.get('/', ah(async (req, res) => ok(res, (await q(`SELECT id,purpose,ref_id,amount,status,method,rz_order_id,rz_payment_id,created_at FROM payments WHERE ${req.user.role === 'ADMIN' ? 'TRUE' : 'user_id=$1'} ORDER BY created_at DESC LIMIT 200`, req.user.role === 'ADMIN' ? [] : [req.user.id])).rows)));

export const refunds = Router(); refunds.use(auth());
refunds.get('/', ah(async (req, res) => ok(res, (await q(`SELECT r.id,r.amount,r.status,r.reason,r.created_at,p.ref_id,p.purpose FROM refunds r JOIN payments p ON p.id=r.payment_id WHERE ${req.user.role === 'ADMIN' ? 'TRUE' : 'p.user_id=$1'} ORDER BY r.created_at DESC`, req.user.role === 'ADMIN' ? [] : [req.user.id])).rows)));
refunds.post('/', ah(async (req, res) => { // partial/explicit refund of a payment: admin only. Customers use POST /orders/:id/cancel
  if (req.user.role !== 'ADMIN') throw new HttpError(403, 'Use order cancellation to request a refund', 'FORBIDDEN');
  const b = parse(z.object({ paymentId: z.string().uuid(), amount: z.number().positive().optional(), reason: z.string().max(200).default('Admin refund') }), req.body);
  ok(res, await pay.refundPayment(b.paymentId, b.amount ?? null, b.reason, req.user.id), 201);
}));
