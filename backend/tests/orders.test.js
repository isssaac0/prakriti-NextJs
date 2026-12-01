import { describe, it, expect } from 'vitest';
import { newCustomer, ADDR, login, as, http } from './helpers.js';
import { pool } from '../src/db.js';
const stock = async (id) => (await pool.query('SELECT stock FROM products WHERE id=$1', [id])).rows[0].stock;
const order = (api, lines, extra = {}) => api.post('/api/orders', { lines, address: ADDR, method: 'COD', ...extra });
describe('cart, coupons & orders', () => {
  it('quotes with server prices and ignores client prices', async () => {
    const c = await newCustomer(); const r = await c.api.post('/api/cart/quote', { lines: [{ pid: 'tomato', qty: 2, price: 1 }] });
    expect(r.body.data).toMatchObject({ subtotal: 96, shipping: 49, total: 145 });
  });
  it('persists the cart across sessions', async () => {
    const c = await newCustomer(); await c.api.put('/api/cart', { lines: [{ key: 'tomato', pid: 'tomato', qty: 3, mode: 'retail' }], couponCode: null });
    expect((await c.api.get('/api/cart')).body.data.lines[0]).toMatchObject({ pid: 'tomato', qty: 3 });
  });
  it('rejects invalid quantities and unknown products', async () => {
    const c = await newCustomer();
    expect((await order(c.api, [{ pid: 'tomato', qty: 0 }])).status).toBe(400); expect((await order(c.api, [{ pid: 'tomato', qty: -2 }])).status).toBe(400);
    expect((await order(c.api, [{ pid: 'ghost', qty: 1 }])).status).toBe(409);
  });
  it('blocks insufficient inventory and leaves stock untouched', async () => {
    const c = await newCustomer(); const before = await stock('paneer');
    const r = await order(c.api, [{ pid: 'paneer', qty: before + 1 }]); expect(r.status).toBe(409); expect(r.body.error.code).toBe('STOCK'); expect(await stock('paneer')).toBe(before);
  });
  it('places a valid COD order, deducts stock, shows in history', async () => {
    const c = await newCustomer(); const before = await stock('milk');
    const r = await order(c.api, [{ pid: 'milk', qty: 4, mode: 'retail' }]); expect(r.status).toBe(201);
    expect(r.body.data.order).toMatchObject({ subtotal: 312, shipping: 49, total: 361, stage: 0 }); expect(await stock('milk')).toBe(before - 4);
    expect((await c.api.get('/api/orders')).body.data.map((o) => o.id)).toContain(r.body.data.order.id);
  });
  it('splits one checkout across sellers; each seller sees only its items', async () => {
    const c = await newCustomer(); const r = await order(c.api, [{ pid: 'tomato', qty: 1 }, { pid: 'paneer', qty: 1 }, { pid: 'honey', qty: 1 }]); expect(r.status).toBe(201);
    const o = r.body.data.order; expect(new Set(o.items.map((i) => i.sellerId))).toEqual(new Set(['s1', 's5', 's2']));
    const s1 = as((await login('SELLER')).token); const mine = (await s1.get(`/api/orders/${o.id}`)).body.data; expect(mine.items.map((i) => i.sellerId)).toEqual(['s1']);
    // a different seller cannot advance s1's item, nor can a customer
    const item = mine.items[0].id; expect((await c.api.post(`/api/orders/${o.id}/items/${item}/advance`)).status).toBe(403);
    expect((await s1.post(`/api/orders/${o.id}/items/${item}/advance`)).body.data.stage).toBe(1);
    const full = (await c.api.get(`/api/orders/${o.id}`)).body.data; expect(full.stage).toBe(0); // order stage = slowest item
    const other = full.items.find((i) => i.sellerId === 's5'); expect((await s1.post(`/api/orders/${o.id}/items/${other.id}/advance`)).status).toBe(403);
  });
  it('enforces farmer-direct MOQ and farm stock', async () => {
    const c = await newCustomer();
    expect((await order(c.api, [{ pid: 'rice', qty: 5, mode: 'farmer' }])).body.error.code).toBe('MOQ');
    const ok = await order(c.api, [{ pid: 'rice', qty: 25, mode: 'farmer' }]); expect(ok.status).toBe(201); expect(ok.body.data.order.items[0]).toMatchObject({ farmerId: 'f1', price: 128 });
    expect((await order(c.api, [{ pid: 'rice', qty: 9000, mode: 'farmer' }])).body.error.code).toBe('FARM_STOCK');
  });
  it('never oversells under concurrent checkouts', async () => {
    await pool.query('UPDATE products SET stock=3 WHERE id=\'cauli\''); const cs = await Promise.all([newCustomer(), newCustomer(), newCustomer(), newCustomer()]);
    const rs = await Promise.all(cs.map((c) => order(c.api, [{ pid: 'cauli', qty: 1 }, { pid: 'cauli', qty: 1 }])));
    const won = rs.filter((r) => r.status === 201).length; expect(won).toBe(1); expect(await stock('cauli')).toBe(1);
  });
  it('validates coupons on the server (min, active, limit, per-user, ownership)', async () => {
    const c = await newCustomer(); const L = [{ pid: 'tomato', qty: 10 }]; // 480
    expect((await c.api.post('/api/coupons/validate', { code: 'ORGANIC100', lines: L })).body.error.code).toBe('COUPON_MIN');
    expect((await c.api.post('/api/coupons/validate', { code: 'DIWALI25', lines: [{ pid: 'ghee', qty: 2 }] })).body.error.code).toBe('COUPON_INACTIVE');
    expect((await c.api.post('/api/coupons/validate', { code: 'NOPE', lines: L })).body.error.code).toBe('COUPON_INVALID');
    const v = await c.api.post('/api/coupons/validate', { code: 'WELCOME10', lines: L }); expect(v.body.data.discount).toBe(48);
    const o = await order(c.api, L, { couponCode: 'WELCOME10' }); expect(o.body.data.order).toMatchObject({ discount: 48, total: 481 });
    expect((await order(c.api, L, { couponCode: 'WELCOME10' })).body.error.code).toBe('COUPON_USED');
    const a = as((await login('ADMIN')).token); await a.post('/api/admin/coupons', { code: 'ONCE5', type: 'flat', value: 5, usageLimit: 1 });
    const c2 = await newCustomer(), c3 = await newCustomer(); expect((await order(c2.api, L, { couponCode: 'ONCE5' })).status).toBe(201); expect((await order(c3.api, L, { couponCode: 'ONCE5' })).body.error.code).toBe('COUPON_LIMIT');
  });
  it('only customers can order; sellers/admin cannot', async () => {
    const s = as((await login('SELLER')).token); expect((await order(s, [{ pid: 'tomato', qty: 1 }])).status).toBe(403);
  });
  it('delivery completes -> settlement + reward points for COD', async () => {
    const c = await newCustomer(); const o = (await order(c.api, [{ pid: 'eggs', qty: 2 }, { pid: 'basket', qty: 4 }])).body.data.order; const a = as((await login('ADMIN')).token);
    for (let i = 0; i < 6; i++) await a.post(`/api/orders/${o.id}/advance`);
    expect((await c.api.get(`/api/orders/${o.id}`)).body.data.stage).toBe(6);
    const rw = (await c.api.get('/api/rewards/me')).body.data; expect(rw.points).toBe(Math.floor(o.total / 10));
    expect((await pool.query('SELECT count(*)::int n FROM seller_settlements WHERE order_item_id = ANY($1)', [o.items.map((i) => i.id)])).rows[0].n).toBe(2);
  });
});
