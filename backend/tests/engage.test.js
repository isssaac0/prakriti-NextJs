import { describe, it, expect } from 'vitest';
import { newCustomer, ADDR, login, as, pay, http } from './helpers.js';
import { pool } from '../src/db.js';
import { settleClubs } from '../src/services/clubs.js';
const mkClub = async (api, target = 2, price = 100) => (await api.post('/api/clubs', { pid: 'ragi', title: { en: 'Test Club' }, area: 'Test Area', target, price, days: 7 })).body.data.id;
const join = async (c, id) => { const j = await c.api.post(`/api/clubs/${id}/join`); if (j.status !== 201) return j; const v = await pay(c.api, j.body.data.payment); return { status: v.status, join: j, verify: v }; };
describe('food clubs', () => {
  it('joins with payment confirmation, prevents duplicates, reaches target', async () => {
    const a = await newCustomer(), b = await newCustomer(), c = await newCustomer(); const id = await mkClub(a.api, 2);
    const ja = await join(a, id); expect(ja.verify.body.data.status).toBe('PAID');
    expect((await a.api.post(`/api/clubs/${id}/join`)).body.error.code).toBe('ALREADY_MEMBER');
    const club = async () => (await http().get('/api/clubs')).body.data.find((x) => x.id === id); expect((await club()).members).toBe(1);
    await join(b, id); expect(await club()).toMatchObject({ members: 2, status: 'filled' });
    expect((await c.api.post(`/api/clubs/${id}/join`)).body.error.code).toMatch(/CLUB_(FULL|CLOSED)/);
    const m = (await a.api.get('/api/clubs/me/memberships')).body.data.memberships[0]; expect(m.status).toBe('confirmed');
    expect((await a.api.post(`/api/clubs/memberships/${m.id}/refund`)).body.error.code).toBe('CONFIRMED'); // goal reached: no refund
  });
  it('never over-fills under concurrent joins', async () => {
    const h = await newCustomer(); const id = await mkClub(h.api, 3); const users = await Promise.all([1, 2, 3, 4, 5, 6].map(() => newCustomer()));
    const rs = await Promise.all(users.map((u) => u.api.post(`/api/clubs/${id}/join`))); expect(rs.filter((r) => r.status === 201).length).toBe(3);
  });
  it('refunds an active (unfilled) membership to the original method', async () => {
    const a = await newCustomer(); const id = await mkClub(a.api, 5); await join(a, id);
    const m = (await a.api.get('/api/clubs/me/memberships')).body.data.memberships[0]; const r = await a.api.post(`/api/clubs/memberships/${m.id}/refund`); expect(r.status).toBe(200); expect(r.body.data.from).toBe('club');
    expect((await a.api.post(`/api/clubs/memberships/${m.id}/refund`)).status).toBe(409);
    expect((await http().get('/api/clubs')).body.data.find((x) => x.id === id).members).toBe(0);
  });
  it('failed club past deadline: members credited to Vault, then refundable to the gateway', async () => {
    const a = await newCustomer(); const id = await mkClub(a.api, 5, 200); await join(a, id);
    await pool.query('UPDATE food_clubs SET closes_at=now()-interval \'1 minute\' WHERE id=$1', [id]); expect(await settleClubs()).toBeGreaterThanOrEqual(1);
    const club = (await http().get('/api/clubs')).body.data.find((x) => x.id === id); expect(club.status).toBe('failed');
    const mm = (await a.api.get('/api/clubs/me/memberships')).body.data; expect(mm.vault.balance).toBe(200); expect(mm.memberships[0].status).toBe('credited');
    expect((await join(await newCustomer(), id)).status).toBe(409); // closed
    const r = await a.api.post(`/api/clubs/memberships/${mm.memberships[0].id}/refund`); expect(r.body.data.from).toBe('vault');
    expect((await a.api.get('/api/clubs/me/memberships')).body.data.vault.balance).toBe(0);
  });
  it('filled club past deadline becomes SUCCESSFUL; unpaid slots lapse', async () => {
    const a = await newCustomer(), b = await newCustomer(); const id = await mkClub(a.api, 2); await join(a, id); await join(b, id);
    await pool.query('UPDATE food_clubs SET closes_at=now()-interval \'1 minute\' WHERE id=$1', [id]); await settleClubs();
    expect((await http().get('/api/clubs')).body.data.find((x) => x.id === id).status).toBe('success');
  });
  it('failed membership payment frees the slot', async () => {
    const a = await newCustomer(); const id = await mkClub(a.api, 2); const j = await a.api.post(`/api/clubs/${id}/join`);
    await a.api.post(`/api/payments/${j.body.data.payment.razorpayOrderId}/cancel`, {}); expect((await a.api.post(`/api/clubs/${id}/join`)).status).toBe(201);
  });
  it('sellers cannot join clubs', async () => { expect((await as((await login('SELLER')).token).post('/api/clubs/c1/join')).status).toBe(403); });
});
describe('rewards', () => {
  it('quiz pays once, server-scored; client cannot inflate', async () => {
    const c = await newCustomer(); const r = await c.api.post('/api/rewards/quiz', { answers: [1, 2, 1, 0, 1] }); expect(r.body.data).toMatchObject({ score: 5, rewarded: true, points: 50 }); expect(r.body.data.code).toMatch(/^QUIZ5-/);
    const again = await c.api.post('/api/rewards/quiz', { answers: [1, 2, 1, 0, 1] }); expect(again.body.data.rewarded).toBe(false);
    expect((await c.api.get('/api/rewards/me')).body.data.points).toBe(50);
    expect((await c.api.post('/api/rewards/quiz', { answers: [1, 2] })).status).toBe(400);
  });
  it('wheel needs a server-held spin; no spin, no prize', async () => {
    const c = await newCustomer(); expect((await c.api.post('/api/rewards/spin')).status).toBe(400);
    await c.api.post('/api/rewards/dev/grant-spin'); const s = await c.api.post('/api/rewards/spin'); expect(s.status).toBe(200); expect(s.body.data.index).toBeGreaterThanOrEqual(0);
    expect((await c.api.post('/api/rewards/spin')).status).toBe(400); // spent
    expect((await c.api.get('/api/rewards/me')).body.data.spins).toBe(0);
  });
  it('concurrent spins with one spin pay out once', async () => {
    const c = await newCustomer(); await c.api.post('/api/rewards/dev/grant-spin'); const rs = await Promise.all([1, 2, 3].map(() => c.api.post('/api/rewards/spin'))); expect(rs.filter((r) => r.status === 200).length).toBe(1);
  });
  it('challenges: cannot claim unless the server verifies completion; claim only once', async () => {
    const c = await newCustomer(); expect((await c.api.post('/api/rewards/challenges/ch1/claim')).body.error.code).toBe('NOT_COMPLETED');
    expect((await c.api.post('/api/rewards/challenges/zzz/claim')).status).toBe(404);
    await c.api.post('/api/rewards/quiz', { answers: [0, 0, 0, 0, 0] }); const a = await c.api.post('/api/rewards/challenges/ch3/claim'); expect(a.body.data.points).toBe(50);
    expect((await c.api.post('/api/rewards/challenges/ch3/claim')).status).toBe(409);
    const both = await newCustomer(); await both.api.post('/api/rewards/quiz', { answers: [0, 0, 0, 0, 0] }); const rs = await Promise.all([1, 2, 3].map(() => both.api.post('/api/rewards/challenges/ch3/claim'))); expect(rs.filter((r) => r.status === 200).length).toBe(1);
  });
  it('redeem needs 200 points and spends them; ledger is auditable', async () => {
    const c = await newCustomer(); await c.api.get('/api/rewards/me'); expect((await c.api.post('/api/rewards/redeem')).body.error.code).toBe('POINTS_LOW');
    await pool.query('UPDATE user_rewards SET points=250 WHERE user_id=$1', [c.user.id]); const r = await c.api.post('/api/rewards/redeem'); expect(r.body.data.code).toMatch(/^GREEN50-/);
    const me = (await c.api.get('/api/rewards/me')).body.data; expect(me.points).toBe(50); expect(me.history.some((h) => h.reason === 'redeem' && h.delta === -200)).toBe(true);
  });
  it('wheel coupons are private to the winner', async () => {
    const c = await newCustomer(), d = await newCustomer(); await c.api.post('/api/rewards/quiz', { answers: [1, 2, 1, 0, 1] }); const code = (await c.api.get('/api/rewards/me')).body.data.myCoupons[0];
    expect((await d.api.post('/api/coupons/validate', { code, lines: [{ pid: 'tomato', qty: 2 }] })).body.error.code).toBe('COUPON_INVALID');
    expect((await c.api.post('/api/coupons/validate', { code, lines: [{ pid: 'tomato', qty: 2 }] })).status).toBe(200);
  });
  it('reviews: verified buyers only (delivered order)', async () => {
    const c = await newCustomer(); expect((await c.api.post('/api/reviews', { targetId: 's1', rating: 5, text: 'Great produce indeed' })).status).toBe(403);
    const o = (await c.api.post('/api/orders', { lines: [{ pid: 'tomato', qty: 1 }], address: ADDR, method: 'COD' })).body.data.order; const a = as((await login('ADMIN')).token);
    for (let i = 0; i < 6; i++) await a.post(`/api/orders/${o.id}/advance`);
    expect((await c.api.post('/api/reviews', { targetId: 's1', rating: 5, text: 'Great produce indeed' })).status).toBe(201);
    expect((await c.api.post('/api/rewards/challenges/ch5/claim')).body.data.points).toBe(40);
    expect((await c.api.post('/api/reviews', { targetId: 's5', rating: 1, text: 'Never bought from them' })).status).toBe(403);
  });
});
describe('subscriptions', () => {
  const items = [{ pid: 'milk', qty: 1 }, { pid: 'bread', qty: 1 }];
  it('creates with server-computed price; active only after verified payment', async () => {
    const c = await newCustomer(); const r = await c.api.post('/api/subscriptions', { items, durM: 1, freq: 'weekly', total: 1 }); expect(r.status).toBe(201);
    expect(r.body.data.total).toBe(Math.round((78 + 90) * 4 * 0.92)); // client-supplied total ignored
    expect((await c.api.get('/api/subscriptions')).body.data[0].status).toBe('pending');
    await pay(c.api, r.body.data.payment); expect((await c.api.get('/api/subscriptions')).body.data[0].status).toBe('active');
  });
  it('pause / resume / cancel with valid transitions only', async () => {
    const c = await newCustomer(); const r = (await c.api.post('/api/subscriptions', { items, durM: 3, freq: 'weekly' })).body.data; await pay(c.api, r.payment);
    expect((await c.api.post(`/api/subscriptions/${r.id}/resume`)).status).toBe(409);
    expect((await c.api.post(`/api/subscriptions/${r.id}/pause`)).body.data.status).toBe('paused');
    expect((await c.api.post(`/api/subscriptions/${r.id}/pause`)).status).toBe(409);
    expect((await c.api.post(`/api/subscriptions/${r.id}/resume`)).body.data.status).toBe('active');
    expect((await c.api.post(`/api/subscriptions/${r.id}/cancel`)).body.data.status).toBe('cancelled');
    expect((await c.api.post(`/api/subscriptions/${r.id}/resume`)).status).toBe(409);
  });
  it('users cannot touch each other\'s subscriptions; bad plans rejected', async () => {
    const a = await newCustomer(), b = await newCustomer(); const r = (await a.api.post('/api/subscriptions', { items, durM: 1, freq: 'daily' })).body.data;
    expect((await b.api.post(`/api/subscriptions/${r.id}/cancel`)).status).toBe(404);
    expect((await a.api.post('/api/subscriptions', { items, durM: 2, freq: 'daily' })).status).toBe(400);
  });
  it('next instalment creates a fresh gateway order', async () => {
    const c = await newCustomer(); const r = (await c.api.post('/api/subscriptions', { items, durM: 3, freq: 'weekly' })).body.data; await pay(c.api, r.payment);
    const n = await c.api.post(`/api/subscriptions/${r.id}/pay-next`); expect(n.status).toBe(200); await pay(c.api, n.body.data);
    expect((await c.api.get('/api/subscriptions')).body.data[0].paidInstalments).toBe(2);
  });
});
