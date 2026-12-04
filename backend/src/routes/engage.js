import { Router } from 'express';
import { z } from 'zod';
import { q, tx } from '../db.js';
import { ah, ok, parse, HttpError, auth, role } from '../lib.js';
import { config } from '../config.js';
import * as clubsSvc from '../services/clubs.js';
import * as subsSvc from '../services/subs.js';
import * as rw from '../services/rewards.js';
import { clubShape } from './catalog.js';

export const clubs = Router();
clubs.get('/', ah(async (_req, res) => { await clubsSvc.settleClubs(); ok(res, (await q("SELECT * FROM food_clubs WHERE status<>'CANCELLED' ORDER BY created_at DESC, id ASC")).rows.map(clubShape)); }));
clubs.use(auth());
clubs.post('/', role('CUSTOMER'), ah(async (req, res) => {
  const b = parse(z.object({ pid: z.string(), title: z.object({ en: z.string().min(3).max(80), hi: z.string().max(80).optional() }), area: z.string().trim().min(3).max(80), target: z.number().int().min(2).max(500), price: z.number().positive().max(1e6), days: z.number().int().min(1).max(30).default(7), closesAt: z.union([z.number(), z.string()]).optional(), qtyPerMember: z.number().int().min(1).max(100).default(1), enforceMoq: z.boolean().optional() }), req.body);
  ok(res, { id: await clubsSvc.createClub(req.user, { pid: b.pid, title_en: b.title.en, title_hi: b.title.hi, area: b.area, target: b.target, price: b.price, days: b.days, closesAt: b.closesAt, qtyPerMember: b.qtyPerMember, enforceMoq: b.enforceMoq }) }, 201);
}));
clubs.delete('/:id', role('CUSTOMER', 'ADMIN'), ah(async (req, res) => ok(res, await clubsSvc.deleteClub(req.user, req.params.id))));
clubs.post('/:id/join', role('CUSTOMER'), ah(async (req, res) => ok(res, await clubsSvc.joinClub(req.user, req.params.id), 201)));
clubs.get('/me/memberships', ah(async (req, res) => {
  await clubsSvc.settleClubs();
  const m = (await q('SELECT m.*,p.method pmethod FROM club_memberships m LEFT JOIN payments p ON p.id=m.payment_id WHERE m.user_id=$1 AND m.status<>\'cancelled\' ORDER BY m.created_at DESC', [req.user.id])).rows;
  ok(res, { memberships: m.map((x) => ({ id: x.id, userId: x.user_id, clubId: x.club_id, amount: x.amount, method: x.method || x.pmethod || 'Online', paidAt: x.paid_at && new Date(x.paid_at).getTime(), status: x.status, refund: x.refund || undefined })), vault: await clubsSvc.vaultOf(req.user.id) });
}));
clubs.post('/:id/dev/fast-forward', ah(async (req, res) => { // development only; 404s in production
  if (!config.demo) throw new HttpError(404, 'Not found', 'NOT_FOUND');
  await q('UPDATE food_clubs SET closes_at=now()-interval \'1 second\' WHERE id=$1 AND status IN (\'OPEN\',\'FILLED\')', [req.params.id]); ok(res, { settled: await clubsSvc.settleClubs() });
}));
clubs.post('/memberships/:id/refund', role('CUSTOMER'), ah(async (req, res) => ok(res, await clubsSvc.refundMembership(req.user, req.params.id))));

export const subs = Router(); subs.use(auth());
subs.get('/', ah(async (req, res) => ok(res, await subsSvc.listSubs(req.user))));
subs.post('/', role('CUSTOMER'), ah(async (req, res) => {
  const b = parse(z.object({ items: z.array(z.object({ pid: z.string(), qty: z.number().int().min(1).max(50) })).min(1).max(20), durM: z.number().int(), freq: z.string() }), req.body);
  ok(res, await subsSvc.createSub(req.user, b), 201);
}));
subs.post('/:id/pay-next', role('CUSTOMER'), ah(async (req, res) => ok(res, await subsSvc.payNext(req.user, req.params.id))));
for (const a of ['pause', 'resume', 'cancel']) subs.post(`/:id/${a}`, role('CUSTOMER'), ah(async (req, res) => ok(res, await subsSvc.transition(req.user, req.params.id, a))));

export const rewards = Router(); rewards.use(auth());
rewards.get('/me', ah(async (req, res) => ok(res, await rw.profile(req.user.id))));
rewards.post('/spin', role('CUSTOMER'), ah(async (req, res) => { // server rolls the wheel; the UI only animates to the returned segment
  const out = await tx(async (c) => {
    await rw.ensure(c, req.user.id);
    await c.query('SELECT 1 FROM user_rewards WHERE user_id=$1 FOR UPDATE', [req.user.id]);
    await rw.addSpin(c, req.user.id, -1, 'spin-used'); // throws if none left
    const total = rw.WHEEL.reduce((a, w) => a + w.w, 0); let r = Math.random() * total; let idx = 0;
    for (let i = 0; i < rw.WHEEL.length; i++) { r -= rw.WHEEL[i].w; if (r <= 0) { idx = i; break; } }
    const w = rw.WHEEL[idx]; let code = null;
    if (w.type === 'points') await rw.addPoints(c, req.user.id, w.value, 'wheel');
    else if (w.type !== 'none') code = await rw.grantCoupon(c, req.user.id, { prefix: 'SPIN', type: w.type, value: w.value, max: w.type === 'percent' ? 300 : 0, min: w.type === 'flat' ? 499 : 0, en: `Reward Wheel: ${w.label}`, hi: `रिवॉर्ड व्हील: ${w.label}` });
    return { index: idx, prize: { id: w.id, label: w.label, type: w.type, value: w.value }, code };
  });
  ok(res, out);
}));
rewards.post('/quiz', role('CUSTOMER'), ah(async (req, res) => {
  const { answers } = parse(z.object({ answers: z.array(z.number().int().min(0).max(3)).length(rw.QUIZ_ANSWERS.length) }), req.body);
  const out = await tx(async (c) => {
    await rw.ensure(c, req.user.id);
    const f = (await c.query('UPDATE user_rewards SET quiz_done=TRUE WHERE user_id=$1 AND quiz_done=FALSE RETURNING user_id', [req.user.id])).rowCount;
    const score = answers.filter((a, i) => a === rw.QUIZ_ANSWERS[i]).length;
    if (!f) return { score, rewarded: false };
    await rw.addPoints(c, req.user.id, score * 10, 'quiz', 'quiz');
    const code = score >= 4 ? await rw.grantCoupon(c, req.user.id, { prefix: 'QUIZ5', type: 'percent', value: 5, max: 100, en: 'Eco Quiz winner — 5% off', hi: 'इको क्विज़ विजेता — 5% छूट' }) : null;
    return { score, rewarded: true, points: score * 10, code };
  });
  ok(res, out);
}));
const ELIGIBLE = {
  ch1: 'SELECT 1 FROM orders WHERE user_id=$1 AND total>=1000 AND status=\'ACTIVE\' AND (payment_status=\'paid\' OR rewards_granted) LIMIT 1',
  ch2: 'SELECT 1 FROM club_memberships WHERE user_id=$1 AND status IN (\'active\',\'confirmed\') LIMIT 1',
  ch3: 'SELECT 1 FROM user_rewards WHERE user_id=$1 AND quiz_done LIMIT 1',
  ch4: 'SELECT 1 FROM subscriptions WHERE user_id=$1 AND status IN (\'active\',\'paused\') LIMIT 1',
  ch5: 'SELECT 1 FROM reviews WHERE user_id=$1 LIMIT 1',
};
rewards.post('/challenges/:id/claim', role('CUSTOMER'), ah(async (req, res) => {
  const ch = rw.CHALLENGES.find((c) => c.id === req.params.id); if (!ch) throw new HttpError(404, 'Unknown challenge', 'NOT_FOUND');
  const out = await tx(async (c) => {
    if (!(await c.query(ELIGIBLE[ch.id], [req.user.id])).rowCount) throw new HttpError(403, 'Challenge not completed yet', 'NOT_COMPLETED'); // server-verified, not client-reported
    const ins = await c.query('INSERT INTO challenge_claims(user_id,challenge_id) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING 1', [req.user.id, ch.id]);
    if (!ins.rowCount) throw new HttpError(409, 'Already claimed', 'ALREADY_CLAIMED');
    await rw.addPoints(c, req.user.id, ch.points, 'challenge', `challenge:${ch.id}`); return { points: ch.points };
  });
  ok(res, out);
}));
rewards.post('/redeem', role('CUSTOMER'), ah(async (req, res) => {
  const code = await tx(async (c) => { await rw.addPoints(c, req.user.id, -200, 'redeem'); return rw.grantCoupon(c, req.user.id, { prefix: 'GREEN50', type: 'flat', value: 50, min: 299, en: 'Green Points reward — ₹50 off', hi: 'ग्रीन पॉइंट्स इनाम — ₹50 की छूट' }); });
  ok(res, { code });
}));
rewards.post('/dev/grant-spin', ah(async (req, res) => { // dev-only; 404s in production
  if (!config.demo) throw new HttpError(404, 'Not found', 'NOT_FOUND');
  await tx((c) => rw.addSpin(c, req.user.id, 1, 'dev-grant')); ok(res, { spins: 1 });
}));

export const reviews = Router();
reviews.get('/:targetId', ah(async (req, res) => ok(res, (await q('SELECT id,rating,text,author,city,verified,created_at FROM reviews WHERE target_id=$1 ORDER BY created_at DESC', [req.params.targetId])).rows)));
reviews.post('/', auth(), role('CUSTOMER'), ah(async (req, res) => {
  const b = parse(z.object({ targetId: z.string(), rating: z.number().int().min(1).max(5), text: z.string().trim().min(8).max(600) }), req.body);
  const farmer = b.targetId.startsWith('f');
  const bought = (await q(`SELECT 1 FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.user_id=$1 AND i.stage=6 AND o.status='ACTIVE' AND ${farmer ? 'i.farmer_id' : 'i.seller_id'}=$2 LIMIT 1`, [req.user.id, b.targetId])).rowCount;
  if (!bought) throw new HttpError(403, 'Only buyers with a delivered order from this seller can review', 'NOT_VERIFIED_BUYER');
  const parts = req.user.name.split(' '); const author = parts[0] + (parts[1] ? ' ' + parts[1][0] + '.' : '');
  await q('INSERT INTO reviews(user_id,target_id,target_type,rating,text,author,city) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id,target_id) WHERE user_id IS NOT NULL DO UPDATE SET rating=$4,text=$5,created_at=now()', [req.user.id, b.targetId, farmer ? 'farmer' : 'seller', b.rating, b.text, author, req.user.city || 'India']);
  ok(res, { saved: true }, 201);
}));

export const eco = Router(); eco.use(auth());
eco.get('/me', ah(async (req, res) => {
  const r = (await q('SELECT COALESCE(sum(amount),0) kg, count(*)::int n FROM eco_contributions WHERE user_id=$1 AND kind=\'plastic_saved_kg\'', [req.user.id])).rows[0];
  ok(res, { plasticSavedKg: Math.round(r.kg * 100) / 100, orders: r.n });
}));
