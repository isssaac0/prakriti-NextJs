import { tx, q } from '../db.js';
import { HttpError, money } from '../lib.js';
import { totals, checkCoupon } from '../pricing.js';
import * as rewards from './rewards.js';

const orderId = () => 'PRK-' + Math.floor(52000 + Math.random() * 900000);

export async function createOrder(user, { lines, couponCode, address, method }) {
  return tx(async (c) => {
    // merge duplicate lines
    const merged = new Map();
    for (const l of lines) { const k = `${l.pid}|${l.mode}|${l.clubId || ''}`; const m = merged.get(k); if (m) m.qty += l.qty; else merged.set(k, { ...l }); }
    const L = [...merged.values()];
    const pids = [...new Set(L.map((l) => l.pid))].sort();
    const prods = new Map((await c.query('SELECT * FROM products WHERE id = ANY($1) ORDER BY id FOR UPDATE', [pids])).rows.map((p) => [p.id, p]));
    const offers = new Map((await c.query('SELECT * FROM farmer_offers WHERE product_id = ANY($1) ORDER BY product_id FOR UPDATE', [pids])).rows.map((o) => [o.product_id, o]));
    // aggregate shelf demand per product (retail lines share one stock pool)
    const demand = new Map();
    const items = [];
    for (const l of L) {
      const p = prods.get(l.pid); if (!p || !p.active) throw new HttpError(409, 'An item in your basket is no longer available', 'ITEM_GONE');
      if (l.mode === 'farmer') {
        const o = offers.get(l.pid);
        if (!o || !o.active) throw new HttpError(409, `${p.en} is not available farmer-direct right now`, 'OFFER_OFF');
        if (l.qty < o.moq) throw new HttpError(400, `Minimum order for ${p.en} from the farmer is ${o.moq} ${p.unit}`, 'MOQ');
        if (o.stock < l.qty) throw new HttpError(409, `Only ${o.stock} ${p.unit} of ${p.en} available from the farmer`, 'FARM_STOCK');
        items.push({ p, qty: l.qty, price: o.price, mode: 'farmer', seller_id: null, farmer_id: o.farmer_id, moq: o.moq, offer: o });
      } else {
        let price = p.price;
        if (l.clubId) {
          const cl = (await c.query('SELECT f.price,f.product_id,f.status,m.status ms FROM food_clubs f JOIN club_memberships m ON m.club_id=f.id AND m.user_id=$2 WHERE f.id=$1', [l.clubId, user.id])).rows[0];
          if (!cl || cl.product_id !== l.pid || !['confirmed'].includes(cl.ms)) throw new HttpError(403, 'Club pricing is only available to confirmed club members', 'CLUB_PRICE');
          price = cl.price;
        }
        demand.set(l.pid, (demand.get(l.pid) || 0) + l.qty);
        items.push({ p, qty: l.qty, price, mode: 'retail', seller_id: p.seller_id, farmer_id: null, moq: null, club_id: l.clubId || null });
      }
    }
    for (const [pid, n] of demand) { const p = prods.get(pid); if (p.stock < n) throw new HttpError(409, p.stock === 0 ? `${p.en} is out of stock` : `Only ${p.stock} ${p.en} left in stock — please reduce the quantity`, 'STOCK'); }
    const subtotal = money(items.reduce((s, i) => s + i.price * i.qty, 0));
    const coupon = couponCode ? await checkCoupon(c, couponCode, user.id, subtotal, true) : null;
    const t = totals(subtotal, coupon);
    const online = method === 'ONLINE';
    let id; for (let i = 0; i < 5; i++) { id = orderId(); if (!(await c.query('SELECT 1 FROM orders WHERE id=$1', [id])).rowCount) break; }
    await c.query('INSERT INTO orders(id,user_id,subtotal,discount,shipping,total,coupon_code,payment_method,payment_status,status,address,city) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
      [id, user.id, t.subtotal, t.discount, t.shipping, t.total, coupon?.code || null, method, online ? 'awaiting' : 'pending', online ? 'AWAITING_PAYMENT' : 'ACTIVE', JSON.stringify(address), address.city]);
    for (const i of items) {
      const r = await c.query('INSERT INTO order_items(order_id,product_id,name,qty,price,mode,seller_id,farmer_id,moq,club_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id', [id, i.p.id, i.p.en, i.qty, i.price, i.mode, i.seller_id, i.farmer_id, i.moq, i.club_id || null]);
      await c.query('INSERT INTO order_status_history(order_id,order_item_id,stage,note,changed_by) VALUES ($1,$2,0,\'Order placed\',$3)', [id, r.rows[0].id, user.id]);
      if (i.mode === 'farmer') await c.query('UPDATE farmer_offers SET stock=stock-$2 WHERE product_id=$1', [i.p.id, i.qty]);
    }
    for (const [pid, n] of demand) await c.query('UPDATE products SET stock=stock-$2 WHERE id=$1', [pid, n]);
    if (coupon) { await c.query('INSERT INTO coupon_redemptions(code,user_id,order_id) VALUES ($1,$2,$3)', [coupon.code, user.id, id]); await c.query('UPDATE coupons SET uses=uses+1 WHERE code=$1', [coupon.code]); }
    return { id, ...t, method };
  });
}

/** Cancels an unfulfilled order: restores stock + coupon use. Idempotent. `c` must be inside a transaction. */
export async function cancelOrder(c, id, note = 'Cancelled') {
  const o = (await c.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [id])).rows[0];
  if (!o || o.status === 'CANCELLED') return false;
  const items = (await c.query('SELECT * FROM order_items WHERE order_id=$1 ORDER BY product_id FOR UPDATE', [id])).rows;
  for (const i of items) {
    if (i.mode === 'farmer') await c.query('UPDATE farmer_offers SET stock=stock+$2 WHERE product_id=$1', [i.product_id, i.qty]);
    else await c.query('UPDATE products SET stock=stock+$2 WHERE id=$1', [i.product_id, i.qty]);
  }
  if (o.coupon_code) { const d = await c.query('DELETE FROM coupon_redemptions WHERE order_id=$1 RETURNING code', [id]); if (d.rowCount) await c.query('UPDATE coupons SET uses=GREATEST(0,uses-1) WHERE code=$1', [o.coupon_code]); }
  await c.query('UPDATE orders SET status=\'CANCELLED\', payment_status=CASE WHEN payment_status=\'paid\' THEN \'refunded\' ELSE \'failed\' END WHERE id=$1', [id]);
  await c.query('INSERT INTO order_status_history(order_id,stage,note) VALUES ($1,0,$2)', [id, note]);
  return true;
}

const COMMISSION = 0.08;
/** Moves ONE order item forward a stage. Sellers/farmers may only touch items that belong to them. */
export async function advanceItem(user, orderId, itemId, to) {
  return tx(async (c) => {
    const it = (await c.query('SELECT i.*,o.status ostatus,o.payment_status,o.payment_method FROM order_items i JOIN orders o ON o.id=i.order_id WHERE i.id=$1 AND i.order_id=$2 FOR UPDATE OF i', [itemId, orderId])).rows[0];
    if (!it) throw new HttpError(404, 'Order item not found', 'NOT_FOUND');
    const mine = user.role === 'ADMIN' || (user.role === 'SELLER' && user.seller_id && it.seller_id === user.seller_id) || (user.role === 'FARMER' && user.farmer_id && it.farmer_id === user.farmer_id);
    if (!mine) throw new HttpError(403, 'This item belongs to another seller', 'FORBIDDEN');
    if (it.ostatus !== 'ACTIVE') throw new HttpError(409, 'This order is not active', 'ORDER_INACTIVE');
    const next = to ?? it.stage + 1;
    if (next !== it.stage + 1 && user.role !== 'ADMIN') throw new HttpError(400, 'Orders move one stage at a time', 'BAD_STAGE');
    if (next < 0 || next > 6 || next <= it.stage && user.role !== 'ADMIN') throw new HttpError(400, 'Invalid stage', 'BAD_STAGE');
    await c.query('UPDATE order_items SET stage=$2 WHERE id=$1', [itemId, next]);
    await c.query('INSERT INTO order_status_history(order_id,order_item_id,stage,changed_by) VALUES ($1,$2,$3,$4)', [orderId, itemId, next, user.id]);
    if (next === 6) {
      const gross = money(it.price * it.qty); const com = money(gross * COMMISSION);
      await c.query('INSERT INTO seller_settlements(seller_id,farmer_id,order_item_id,gross,commission,net) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING', [it.seller_id, it.farmer_id, itemId, gross, com, money(gross - com)]);
      const left = (await c.query('SELECT count(*)::int n FROM order_items WHERE order_id=$1 AND stage<6', [orderId])).rows[0].n;
      if (left === 0) { await rewards.onOrderSettled(c, orderId); if (it.payment_method === 'COD') await c.query('UPDATE orders SET payment_status=\'paid\' WHERE id=$1', [orderId]); }
    }
    return { itemId, stage: next };
  });
}

const shape = (o, items) => ({
  id: o.id, userId: o.user_id,
  customerName: o.user_name || o.address?.name || 'Customer',
  customerDeleted: Boolean(o.user_deleted_at),
  subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, total: o.total, coupon: o.coupon_code,
  payment: { method: o.payment_method === 'COD' ? 'COD' : (o.pay_method || 'Online'), status: o.payment_status, txn: o.rz_payment_id || null },
  status: o.status, city: o.city, address: o.address, createdAt: new Date(o.created_at).getTime(), live: false,
  stage: items.length ? Math.min(...items.map((i) => i.stage)) : 0,
  items: items.map((i) => ({ id: i.id, pid: i.product_id, qty: i.qty, price: i.price, name: i.name, sellerId: i.seller_id, farmerId: i.farmer_id, mode: i.mode, moq: i.moq, stage: i.stage })),
});
/** Role-scoped order list: customers see their own, sellers/farmers only orders that contain their items (and only their items), admins all. */
export async function listOrders(user, orderId = null) {
  let where = 'o.status<>\'AWAITING_PAYMENT\' OR o.user_id=$1'; const params = [user.id];
  if (user.role === 'CUSTOMER') where = 'o.user_id=$1';
  else if (user.role === 'SELLER') { where = 'o.status=\'ACTIVE\' AND EXISTS (SELECT 1 FROM order_items x WHERE x.order_id=o.id AND x.seller_id=$1)'; params[0] = user.seller_id || '-'; }
  else if (user.role === 'FARMER') { where = 'o.status=\'ACTIVE\' AND EXISTS (SELECT 1 FROM order_items x WHERE x.order_id=o.id AND x.farmer_id=$1)'; params[0] = user.farmer_id || '-'; }
  if (orderId) { params.push(orderId); where = `(${where}) AND o.id=$${params.length}`; }
  const orders = (await q(`SELECT o.*, u.name user_name, u.deleted_at user_deleted_at,
      (SELECT rz_payment_id FROM payments p WHERE p.purpose='ORDER' AND p.ref_id=o.id AND p.status IN ('PAID','REFUNDED','PARTIALLY_REFUNDED') LIMIT 1) rz_payment_id,
      (SELECT method FROM payments p WHERE p.purpose='ORDER' AND p.ref_id=o.id AND p.method IS NOT NULL ORDER BY created_at DESC LIMIT 1) pay_method
      FROM orders o LEFT JOIN users u ON u.id=o.user_id WHERE ${where} ORDER BY o.created_at DESC LIMIT 300`, params)).rows;
  if (!orders.length) return [];
  const its = (await q('SELECT * FROM order_items WHERE order_id = ANY($1)', [orders.map((o) => o.id)])).rows;
  return orders.map((o) => {
    let mine = its.filter((i) => i.order_id === o.id);
    if (user.role === 'SELLER') mine = mine.filter((i) => i.seller_id === user.seller_id);
    if (user.role === 'FARMER') mine = mine.filter((i) => i.farmer_id === user.farmer_id);
    return shape(o, mine);
  });
}
