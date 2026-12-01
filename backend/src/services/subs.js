import { tx, q } from '../db.js';
import { HttpError, rid, money } from '../lib.js';
import { createPayment } from './payments.js';

export const DURS = { 1: 8, 3: 12, 6: 15 }; export const FREQ = { daily: 30, alt: 15, weekly: 4 };
/** Price comes from DB product prices; the browser's total is ignored. */
export async function createSub(user, { items, durM, freq }) {
  if (!(durM in DURS) || !(freq in FREQ)) throw new HttpError(400, 'Invalid plan', 'BAD_PLAN');
  const ps = (await q('SELECT id,price FROM products WHERE id = ANY($1) AND active', [items.map((i) => i.pid)])).rows;
  if (ps.length !== new Set(items.map((i) => i.pid)).size) throw new HttpError(400, 'Unknown product in subscription', 'BAD_ITEM');
  const per = items.reduce((s, i) => s + ps.find((p) => p.id === i.pid).price * i.qty, 0);
  const deliveries = FREQ[freq] * durM; const total = Math.round(per * deliveries * (1 - DURS[durM] / 100));
  const id = rid('SUB-'); const monthly = money(total / durM);
  await tx(async (c) => {
    await c.query('INSERT INTO subscriptions(id,user_id,dur_m,off,freq,deliveries,total,per_delivery) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [id, user.id, durM, DURS[durM], freq, deliveries, total, per]);
    for (const i of items) await c.query('INSERT INTO subscription_items(sub_id,product_id,qty) VALUES ($1,$2,$3)', [id, i.pid, i.qty]);
  });
  try { return { id, total, monthly, payment: await createPayment({ purpose: 'SUBSCRIPTION', refId: id, userId: user.id, amount: monthly }) }; }
  catch (e) { await q('UPDATE subscriptions SET status=\'cancelled\' WHERE id=$1', [id]); throw e; }
}
/** Next monthly instalment as a fresh Razorpay order the customer authorises. (Automatic debit needs Razorpay Subscriptions/e-mandate enabled on the account — see README.) */
export async function payNext(user, id) {
  const s = (await q('SELECT * FROM subscriptions WHERE id=$1 AND user_id=$2', [id, user.id])).rows[0];
  if (!s) throw new HttpError(404, 'Subscription not found', 'NOT_FOUND');
  if (!['active', 'payment_failed'].includes(s.status)) throw new HttpError(409, 'Subscription is not active', 'BAD_STATE');
  const paid = (await q('SELECT count(*)::int n FROM subscription_payments WHERE sub_id=$1 AND status=\'PAID\'', [id])).rows[0].n;
  if (paid >= s.dur_m) throw new HttpError(409, 'All instalments are paid', 'DONE');
  return createPayment({ purpose: 'SUBSCRIPTION', refId: id, userId: user.id, amount: money(s.total / s.dur_m) });
}
const MOVES = { pause: ['active', 'paused'], resume: ['paused', 'active'], cancel: ['active', 'paused', 'pending', 'payment_failed'] };
export async function transition(user, id, action) {
  const to = { pause: 'paused', resume: 'active', cancel: 'cancelled' }[action];
  const r = await q('UPDATE subscriptions SET status=$3, mandate=CASE WHEN $3=\'cancelled\' THEN COALESCE(mandate,\'{}\'::jsonb)||\'{"revoked":true}\' ELSE mandate END WHERE id=$1 AND user_id=$2 AND status = ANY($4) RETURNING id', [id, user.id, to, MOVES[action].filter((x) => x !== to && (action !== 'resume' || x === 'paused'))]);
  if (!r.rowCount) { const e = (await q('SELECT status FROM subscriptions WHERE id=$1 AND user_id=$2', [id, user.id])).rows[0]; if (!e) throw new HttpError(404, 'Subscription not found', 'NOT_FOUND'); throw new HttpError(409, `Cannot ${action} a ${e.status} subscription`, 'BAD_STATE'); }
  return { id, status: to };
}
export async function listSubs(user) {
  const s = (await q(`SELECT s.*,(SELECT count(*)::int FROM subscription_payments p WHERE p.sub_id=s.id AND p.status='PAID') paid FROM subscriptions s WHERE ${user.role === 'ADMIN' ? 'TRUE' : 's.user_id=$1'} ORDER BY created_at DESC`, user.role === 'ADMIN' ? [] : [user.id])).rows;
  const its = s.length ? (await q('SELECT * FROM subscription_items WHERE sub_id = ANY($1)', [s.map((x) => x.id)])).rows : [];
  return s.map((x) => ({ id: x.id, userId: x.user_id, items: its.filter((i) => i.sub_id === x.id).map((i) => ({ pid: i.product_id, qty: i.qty })), durM: x.dur_m, off: x.off, freq: x.freq, total: x.total, deliveries: x.deliveries, status: x.status, paidInstalments: x.paid, mandate: x.mandate, createdAt: new Date(x.created_at).getTime() }));
}
