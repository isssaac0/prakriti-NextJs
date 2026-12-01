// Drives the REAL frontend Zustand store (src/store.js) against the real Express app + Postgres.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app, fakeGateway } from './helpers.js';
import { checkoutSignature } from '../src/services/razorpay.js';
let server, store;
beforeAll(async () => {
  await new Promise((r) => { server = app.listen(0, r); }); const port = server.address().port;
  const real = globalThis.fetch; globalThis.fetch = (u, o) => real(String(u).startsWith('/api') ? `http://127.0.0.1:${port}${u}` : u, o);
  const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  globalThis.window = { Razorpay: class { constructor(o) { this.o = o; this.h = {}; } on(e, f) { this.h[e] = f; } open() { const id = 'pay_ui' + Math.random().toString(36).slice(2, 9); setTimeout(() => (globalThis.__payFail ? this.h['payment.failed']({ error: { description: 'declined' } }) : this.o.handler({ razorpay_order_id: this.o.order_id, razorpay_payment_id: id, razorpay_signature: checkoutSignature(this.o.order_id, id) })), 5); } } };
  store = (await import('../../src/store.js')).useStore;
});
afterAll(() => server.close());
const S = () => store.getState();
const ADDR = { name: 'Test User', phone: '9876543210', line: '14 Model Town', city: 'Jalandhar', state: 'Punjab', pin: '144001' };
describe('frontend store ↔ backend', () => {
  it('bootstraps the catalogue from the API', async () => { await S().bootstrap(); expect(S().products.length).toBeGreaterThanOrEqual(39); expect(S().offers.atta.moq).toBe(25); expect(S().clubs.length).toBeGreaterThanOrEqual(6); expect(S().config.razorpay).toBe(true); });
  it('wrong credentials surface a real error; demo login works', async () => {
    const bad = await S().login({ email: 'aarav@example.in', password: 'nope1234', role: 'customer' }); expect(bad.ok).toBe(false); expect(S().user).toBeNull();
    expect((await S().demoLogin('customer')).ok).toBe(true); expect(S().user.role).toBe('customer'); expect(S().orders).toBeInstanceOf(Array);
  });
  it('basket → COD order → appears in orders; stock drops on the shelf', async () => {
    const before = S().products.find((p) => p.id === 'tomato').stock; S().addToCart('tomato', 3);
    const r = await S().placeOrder({ method: 'COD', address: ADDR }); expect(r.error).toBeUndefined(); expect(r.order.total).toBe(3 * 48 + 49);
    expect(S().cart).toEqual([]); expect(S().orders.some((o) => o.id === r.order.id)).toBe(true); expect(S().products.find((p) => p.id === 'tomato').stock).toBe(before - 3);
  });
  it('coupon is validated by the server', async () => {
    S().addToCart('ghee', 1); expect((await S().applyCoupon('NOPE')).ok).toBe(false); expect((await S().applyCoupon('DIWALI25')).ok).toBe(false);
    expect((await S().applyCoupon('farm20')).ok).toBe(true); expect(S().couponCode).toBe('FARM20'); S().clearCart();
  });
  it('ONLINE order: Razorpay stub → server verifies → order paid', async () => {
    S().clearCart(); S().addToCart('paneer', 1); const r = await S().placeOrder({ method: 'ONLINE', address: ADDR }); expect(r.error).toBeUndefined(); expect(r.order.payment.status).toBe('paid');
  });
  it('failed online payment leaves basket intact and stock restored', async () => {
    S().clearCart(); S().addToCart('lemon', 2); const before = S().products.find((p) => p.id === 'lemon').stock; globalThis.__payFail = true;
    const r = await S().placeOrder({ method: 'ONLINE', address: ADDR }); globalThis.__payFail = false; expect(r.error).toMatch(/declined/); expect(S().cart.length).toBe(1); expect(S().products.find((p) => p.id === 'lemon').stock).toBe(before);
  });
  it('food club join pays through Razorpay; duplicate is refused', async () => {
    const c = S().clubs.find((x) => x.status === 'open'); const r = await S().joinClub(c.id); expect(r.ok).toBe(true); expect(S().memberships.some((m) => m.clubId === c.id && m.status !== 'cancelled')).toBe(true);
    expect((await S().joinClub(c.id)).ok).toBe(false);
  });
  it('rewards: quiz scored server-side; wheel needs a spin; subscription flow', async () => {
    const q = await S().submitQuiz([1, 2, 1, 0, 1]); expect(q.score).toBe(5); expect(S().quizDone).toBe(true); expect((await S().spinWheel()).ok === false || S().spins > 0).toBe(true);
    const s = await S().addSub({ items: [{ pid: 'milk', qty: 1 }], durM: 1, freq: 'weekly' }); expect(s.ok).toBe(true); const sub = S().subs[0]; expect(sub.status).toBe('active');
    await S().setSubStatus(sub.id, 'paused'); expect(S().subs[0].status).toBe('paused');
  });
  it('seller session: sees only own orders and can update stock', async () => {
    S().logout(); await S().demoLogin('seller'); expect(S().user.sellerId).toBe('s1'); expect(S().orders.every((o) => o.items.every((i) => i.sellerId === 's1'))).toBe(true);
    await S().setStock('tomato', 777); await S().refreshCatalog(); expect(S().products.find((p) => p.id === 'tomato').stock).toBe(777);
  });
  it('admin session loads users; logout clears private state', async () => {
    S().logout(); await S().demoLogin('admin'); expect(S().users.length).toBeGreaterThan(5); S().logout(); expect(S().users).toEqual([]); expect(S().token).toBeNull();
  });
});
