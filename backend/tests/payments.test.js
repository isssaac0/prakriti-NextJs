import { describe, it, expect } from 'vitest';
import { newCustomer, ADDR, login, as, pay, hook, http, fakeGateway } from './helpers.js';
import { pool } from '../src/db.js';
const stock = async (id) => (await pool.query('SELECT stock FROM products WHERE id=$1', [id])).rows[0].stock;
const online = (api, lines = [{ pid: 'spinach', qty: 2 }]) => api.post('/api/orders', { lines, address: ADDR, method: 'ONLINE' });
describe('razorpay payments', () => {
  it('creates a gateway order server-side with the DB-computed amount', async () => {
    const c = await newCustomer(); const r = await online(c.api); expect(r.status).toBe(201);
    expect(r.body.data.payment).toMatchObject({ amount: 10900, currency: 'INR', keyId: 'rzp_test_key' }); // 2 x ₹30 + ₹49 shipping = ₹109, in paise
    expect(r.body.data.order.payment.status).toBe('awaiting');
    // an awaiting-payment order is invisible to sellers until paid
    const s = as((await login('SELLER')).token); expect((await s.get(`/api/orders/${r.body.data.order.id}`)).status).toBe(404);
  });
  it('verifies a valid signature, marks paid, and is idempotent', async () => {
    const c = await newCustomer(); const r = (await online(c.api)).body.data; const v = await pay(c.api, r.payment); expect(v.status).toBe(200); expect(v.body.data.status).toBe('PAID');
    const o = (await c.api.get(`/api/orders/${r.order.id}`)).body.data; expect(o.payment.status).toBe('paid');
    const again = await c.api.post('/api/payments/verify', { razorpay_order_id: r.payment.razorpayOrderId, razorpay_payment_id: 'pay_other', razorpay_signature: 'x' }); expect(again.status).toBe(400);
    expect((await pool.query('SELECT count(*)::int n FROM payments WHERE ref_id=$1 AND status=\'PAID\'', [r.order.id])).rows[0].n).toBe(1);
    expect((await c.api.get('/api/rewards/me')).body.data.points).toBe(Math.floor(o.total / 10)); // reward granted once, only after verified payment
  });
  it('rejects an invalid signature and does NOT mark the order paid', async () => {
    const c = await newCustomer(); const r = (await online(c.api)).body.data; const v = await pay(c.api, r.payment, false); expect(v.status).toBe(400); expect(v.body.error.code).toBe('BAD_SIGNATURE');
    expect((await c.api.get(`/api/orders/${r.order.id}`)).body.data.payment.status).toBe('awaiting');
  });
  it('another user cannot verify someone else\'s payment', async () => {
    const a = await newCustomer(), b = await newCustomer(); const r = (await online(a.api)).body.data; expect((await pay(b.api, r.payment)).status).toBe(404);
  });
  it('failed/dismissed payment cancels the order and restores stock', async () => {
    const c = await newCustomer(); const before = await stock('lemon'); const r = (await online(c.api, [{ pid: 'lemon', qty: 3 }])).body.data; expect(await stock('lemon')).toBe(before - 3);
    const f = await c.api.post(`/api/payments/${r.payment.razorpayOrderId}/cancel`, { reason: 'user closed' }); expect(f.body.data.released).toBe(true);
    expect(await stock('lemon')).toBe(before); expect((await c.api.get(`/api/orders/${r.order.id}`)).body.data.status).toBe('CANCELLED');
  });
  it('webhook: bad signature rejected; captured settles; duplicate is a no-op', async () => {
    const c = await newCustomer(); const r = (await online(c.api)).body.data; const body = { event: 'payment.captured', payload: { payment: { entity: { id: 'pay_wh1' + Date.now(), order_id: r.payment.razorpayOrderId, amount: 10900, method: 'upi' } } } };
    expect((await hook('payment.captured', body, 'wrong-secret')).status).toBe(400);
    const id = 'evt_dup_' + Date.now(); expect((await hook('x', body, 'whsec_test', id)).body.data.received).toBe(true);
    expect((await hook('x', body, 'whsec_test', id)).body.data.duplicate).toBe(true);
    expect((await c.api.get(`/api/orders/${r.order.id}`)).body.data.payment.status).toBe('paid');
    // a second, differently-ID'd capture event for the same order must not double-settle either
    await hook('x', body, 'whsec_test'); expect((await pool.query('SELECT count(*)::int n FROM payments WHERE ref_id=$1 AND status=\'PAID\'', [r.order.id])).rows[0].n).toBe(1);
  });
  it('webhook ignores a captured event whose amount does not match', async () => {
    const c = await newCustomer(); const r = (await online(c.api)).body.data;
    await hook('x', { event: 'payment.captured', payload: { payment: { entity: { id: 'pay_bad', order_id: r.payment.razorpayOrderId, amount: 100 } } } });
    expect((await c.api.get(`/api/orders/${r.order.id}`)).body.data.payment.status).toBe('awaiting');
  });
  it('webhook payment.failed cancels the order', async () => {
    const c = await newCustomer(); const r = (await online(c.api)).body.data;
    await hook('x', { event: 'payment.failed', payload: { payment: { entity: { id: 'pay_f', order_id: r.payment.razorpayOrderId, error_description: 'declined' } } } });
    expect((await c.api.get(`/api/orders/${r.order.id}`)).body.data.status).toBe('CANCELLED');
  });
  it('refunds a paid, unshipped order through the gateway and restores stock; shipped orders cannot be self-cancelled', async () => {
    const c = await newCustomer(); const before = await stock('curd'); const r = (await online(c.api, [{ pid: 'curd', qty: 2 }])).body.data; await pay(c.api, r.payment);
    const x = await c.api.post(`/api/orders/${r.order.id}/cancel`, {}); expect(x.status).toBe(200); expect(x.body.data.refund.amount).toBe(r.order.total);
    expect(fakeGateway.calls.at(-1)[0]).toBe('refund'); expect(await stock('curd')).toBe(before);
    expect((await c.api.post(`/api/orders/${r.order.id}/cancel`, {})).status).toBe(409);
    const r2 = (await online(c.api, [{ pid: 'curd', qty: 1 }])).body.data; await pay(c.api, r2.payment); const a = as((await login('ADMIN')).token);
    for (let i = 0; i < 4; i++) await a.post(`/api/orders/${r2.order.id}/advance`); expect((await c.api.post(`/api/orders/${r2.order.id}/cancel`, {})).body.error.code).toBe('SHIPPED');
  });
  it('online checkout fails cleanly (and releases stock) when the gateway is down', async () => {
    const { setGateway } = await import('../src/services/razorpay.js'); const { fakeGateway: g } = await import('./helpers.js'); const c = await newCustomer(); const before = await stock('jeera');
    setGateway({ orders: { create: async () => { throw new Error('gateway down'); } } });
    const r = await online(c.api, [{ pid: 'jeera', qty: 1 }]); setGateway(g); expect(r.status).toBe(500); expect(await stock('jeera')).toBe(before);
  });
});
