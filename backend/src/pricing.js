import { HttpError, money } from './lib.js';
export const FREE_SHIP_MIN = 499, SHIP_FEE = 49;
/** The ONLY place order totals are computed. Mirrors the storefront's display maths but is authoritative. */
export function totals(subtotal, coupon) {
  let shipping = subtotal === 0 || subtotal >= FREE_SHIP_MIN ? 0 : SHIP_FEE; let discount = 0;
  if (coupon) {
    if (coupon.type === 'percent') discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.max_discount > 0 ? coupon.max_discount : 1e9);
    else if (coupon.type === 'flat') discount = Math.min(coupon.value, subtotal);
    else if (coupon.type === 'ship') shipping = 0;
  }
  return { subtotal: money(subtotal), discount: money(discount), shipping, total: money(Math.max(0, subtotal - discount + shipping)) };
}
/** Validates a coupon for a user + subtotal. `c` is a pg client/pool; pass lock=true inside an order transaction. */
export async function checkCoupon(c, code, userId, subtotal, lock = false) {
  const { rows } = await c.query(`SELECT * FROM coupons WHERE code=$1 ${lock ? 'FOR UPDATE' : ''}`, [String(code).trim().toUpperCase()]);
  const cp = rows[0];
  if (!cp || (cp.owner_user_id && cp.owner_user_id !== userId)) throw new HttpError(400, 'Invalid coupon code', 'COUPON_INVALID');
  if (!cp.active) throw new HttpError(400, 'This coupon is no longer active', 'COUPON_INACTIVE');
  if (cp.expires_at && new Date(cp.expires_at) < new Date()) throw new HttpError(400, 'This coupon has expired', 'COUPON_EXPIRED');
  if (cp.usage_limit != null && cp.uses >= cp.usage_limit) throw new HttpError(400, 'This coupon has reached its usage limit', 'COUPON_LIMIT');
  if (subtotal < cp.min_purchase) throw new HttpError(400, `Add items worth ₹${Math.ceil(cp.min_purchase - subtotal)} more to use ${cp.code}`, 'COUPON_MIN');
  if (cp.per_user_limit) {
    const u = await c.query('SELECT count(*)::int n FROM coupon_redemptions r JOIN orders o ON o.id=r.order_id WHERE r.code=$1 AND r.user_id=$2 AND o.status<>\'CANCELLED\'', [cp.code, userId]);
    if (u.rows[0].n >= cp.per_user_limit && cp.code !== 'FREESHIP') throw new HttpError(400, 'You have already used this coupon', 'COUPON_USED');
  }
  return cp;
}
