import { tx, q } from '../db.js';
import { HttpError, money } from '../lib.js';
import { config } from '../config.js';
import { gateway, createRefund, verifyCheckoutSignature, fakePaymentsEnabled } from './razorpay.js';

export { createRefund };
import { cancelOrder } from './orders.js';
import * as rewards from './rewards.js';

const paise = (n) => Math.round(n * 100);

/** Creates the Razorpay order (server side) and records a CREATED payment. The amount always comes from the DB-computed record, never the client. */
export async function createPayment({ purpose, refId, userId, amount }) {
  const rz = await gateway().orders.create({ amount: paise(amount), currency: 'INR', receipt: String(refId).slice(0, 40), notes: { purpose, refId } });
  const { rows } = await q('INSERT INTO payments(purpose,ref_id,user_id,amount,rz_order_id) VALUES ($1,$2,$3,$4,$5) RETURNING id', [purpose, refId, userId, amount, rz.id]);
  return { paymentId: rows[0].id, keyId: config.razorpay.keyId || 'rzp_demo', demo: fakePaymentsEnabled(), razorpayOrderId: rz.id, amount: paise(amount), currency: 'INR' };
}

/** Idempotent: the first caller flips CREATED/FAILED -> PAID and applies side-effects; later callers (retry, webhook) are no-ops. */
export async function settlePaid(rzOrderId, rzPaymentId, method = null) {
  const out = await tx(async (c) => {
    const p = (await c.query('UPDATE payments SET status=\'PAID\', rz_payment_id=$2, method=COALESCE($3,method), verified_at=now() WHERE rz_order_id=$1 AND status IN (\'CREATED\',\'FAILED\') RETURNING *', [rzOrderId, rzPaymentId, method])).rows[0];
    if (!p) return { already: true };
    let refund = false;
    if (p.purpose === 'ORDER') {
      const o = (await c.query('SELECT status FROM orders WHERE id=$1 FOR UPDATE', [p.ref_id])).rows[0];
      if (!o || o.status !== 'AWAITING_PAYMENT') refund = true; // order was cancelled/expired before the money arrived
      else { await c.query('UPDATE orders SET payment_status=\'paid\', status=\'ACTIVE\' WHERE id=$1', [p.ref_id]); await rewards.onOrderSettled(c, p.ref_id); }
    } else if (p.purpose === 'CLUB') {
      const m = (await c.query('SELECT * FROM club_memberships WHERE id=$1 FOR UPDATE', [p.ref_id])).rows[0];
      const club = m && (await c.query('SELECT * FROM food_clubs WHERE id=$1 FOR UPDATE', [m.club_id])).rows[0];
      if (!m || m.status !== 'pending' || !['OPEN', 'FILLED'].includes(club.status)) refund = true;
      else {
        await c.query('UPDATE club_memberships SET status=\'active\', method=$2, paid_at=now() WHERE id=$1', [m.id, method]);
        const upd = (await c.query('UPDATE food_clubs SET members=members+1 WHERE id=$1 RETURNING members,target', [club.id])).rows[0];
        if (upd.members >= upd.target) { await c.query('UPDATE food_clubs SET status=\'FILLED\' WHERE id=$1', [club.id]); await c.query('UPDATE club_memberships SET status=\'confirmed\' WHERE club_id=$1 AND status=\'active\'', [club.id]); }
      }
    } else if (p.purpose === 'SUBSCRIPTION') {
      const s = (await c.query('SELECT * FROM subscriptions WHERE id=$1 FOR UPDATE', [p.ref_id])).rows[0];
      if (!s || ['cancelled'].includes(s.status)) refund = true;
      else { await c.query('UPDATE subscriptions SET status=CASE WHEN status IN (\'pending\',\'payment_failed\') THEN \'active\' ELSE status END WHERE id=$1', [s.id]); await c.query('INSERT INTO subscription_payments(sub_id,payment_id,amount,status) VALUES ($1,$2,$3,\'PAID\')', [s.id, p.id, p.amount]); }
    }
    return { payment: p, refund };
  });
  if (out.refund) await refundPayment(out.payment.id, null, 'Auto-refund: item no longer available when payment arrived').catch((e) => console.error('auto-refund failed', e));
  return out;
}

export async function settleFailed(rzOrderId, reason = 'Payment failed') {
  return tx(async (c) => {
    const p = (await c.query('UPDATE payments SET status=\'FAILED\', failure_reason=$2 WHERE rz_order_id=$1 AND status=\'CREATED\' RETURNING *', [rzOrderId, reason])).rows[0];
    if (!p) return { already: true };
    if (p.purpose === 'ORDER') await cancelOrder(c, p.ref_id, 'Payment failed — order cancelled, stock released');
    else if (p.purpose === 'CLUB') await c.query('UPDATE club_memberships SET status=\'cancelled\' WHERE id=$1 AND status=\'pending\'', [p.ref_id]);
    else if (p.purpose === 'SUBSCRIPTION') await c.query('UPDATE subscriptions SET status=\'payment_failed\' WHERE id=$1 AND status=\'pending\'', [p.ref_id]);
    return { payment: p };
  });
}

/** Client-callable verification: signature must match, then we settle. The browser saying "success" alone changes nothing. */
export async function verifyAndSettle(userId, { razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const p = (await q('SELECT * FROM payments WHERE rz_order_id=$1 AND user_id=$2', [razorpay_order_id, userId])).rows[0];
  if (!p) throw new HttpError(404, 'Payment not found', 'NOT_FOUND');
  if (!verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) throw new HttpError(400, 'Payment signature could not be verified', 'BAD_SIGNATURE');
  let method = null;
  if (!fakePaymentsEnabled()) { try { const rp = await gateway().payments?.fetch?.(razorpay_payment_id); method = rp?.method || null; } catch { /* optional */ } }
  const r = await settlePaid(razorpay_order_id, razorpay_payment_id, method);
  const fresh = (await q('SELECT id,purpose,ref_id,status,amount FROM payments WHERE id=$1', [p.id])).rows[0];
  return { status: fresh.status, purpose: fresh.purpose, refId: fresh.ref_id, duplicate: !!r.already };
}

/** Full or partial refund through Razorpay; rows are only written after the gateway accepts the refund. */
export async function refundPayment(paymentId, amount = null, reason = 'Refund', requestedBy = null) {
  return tx(async (c) => {
    const p = (await c.query('SELECT * FROM payments WHERE id=$1 FOR UPDATE', [paymentId])).rows[0];
    if (!p || !p.rz_payment_id || !['PAID', 'PARTIALLY_REFUNDED'].includes(p.status)) throw new HttpError(409, 'This payment cannot be refunded', 'NOT_REFUNDABLE');
    const done = (await c.query('SELECT COALESCE(sum(amount),0) s FROM refunds WHERE payment_id=$1', [paymentId])).rows[0].s;
    const left = money(p.amount - done); const amt = money(amount ?? left);
    if (amt <= 0 || amt > left) throw new HttpError(400, 'Invalid refund amount', 'BAD_AMOUNT');
    const rf = await createRefund(p.rz_payment_id, paise(amt), { reason });
    await c.query('INSERT INTO refunds(payment_id,amount,rz_refund_id,reason,requested_by) VALUES ($1,$2,$3,$4,$5)', [paymentId, amt, rf.id, reason, requestedBy]);
    await c.query('UPDATE payments SET status=$2 WHERE id=$1', [paymentId, amt >= left ? 'REFUNDED' : 'PARTIALLY_REFUNDED']);
    return { refundId: rf.id, amount: amt, paymentId };
  });
}

/** Customer-initiated: cancel + refund an order that has not shipped yet. */
export async function refundOrder(user, orderId) {
  const o = (await q('SELECT o.*,(SELECT max(stage) FROM order_items WHERE order_id=o.id) maxstage FROM orders o WHERE id=$1', [orderId])).rows[0];
  if (!o || (o.user_id !== user.id && user.role !== 'ADMIN')) throw new HttpError(404, 'Order not found', 'NOT_FOUND');
  if (o.status === 'CANCELLED') throw new HttpError(409, 'Order already cancelled', 'ALREADY');
  if (o.maxstage >= 4 && user.role !== 'ADMIN') throw new HttpError(409, 'This order has already shipped and can no longer be cancelled', 'SHIPPED');
  const pay = (await q('SELECT id FROM payments WHERE purpose=\'ORDER\' AND ref_id=$1 AND status=\'PAID\'', [orderId])).rows[0];
  let refund = null;
  if (pay) refund = await refundPayment(pay.id, null, 'Order cancelled', user.id); // gateway first: if it fails the order stays intact
  await tx((c) => cancelOrder(c, orderId, 'Cancelled by ' + user.role.toLowerCase()));
  return { cancelled: true, refund };
}

export const releaseStale = async () => { // abandoned checkouts free their stock/slots after 30 minutes
  const stale = (await q('SELECT rz_order_id FROM payments WHERE status=\'CREATED\' AND created_at < now() - interval \'30 minutes\'')).rows;
  for (const s of stale) await settleFailed(s.rz_order_id, 'Abandoned').catch(() => {});
  return stale.length;
};

/** Demo gateway only: the fake QR checkout reports its outcome here. Refused whenever real Razorpay keys are configured or in production. */
export async function demoResolve(userId, rzOrderId, outcome) {
  if (!fakePaymentsEnabled()) throw new HttpError(404, 'Not found', 'NOT_FOUND');
  const p = (await q('SELECT id FROM payments WHERE rz_order_id=$1 AND user_id=$2', [rzOrderId, userId])).rows[0];
  if (!p) throw new HttpError(404, 'Payment not found', 'NOT_FOUND');
  if (outcome === 'success') await settlePaid(rzOrderId, `pay_demo_${Date.now().toString(36)}`, 'UPI');
  else await settleFailed(rzOrderId, 'Payment failed (demo)');
  const fresh = (await q('SELECT status FROM payments WHERE id=$1', [p.id])).rows[0];
  return { status: fresh.status };
}
