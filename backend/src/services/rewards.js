import { q } from '../db.js';
import { HttpError, rid } from '../lib.js';

export const WHEEL = [
  { id: 'p5', label: '5% OFF', type: 'percent', value: 5, w: 20 }, { id: 'f50', label: '₹50 OFF', type: 'flat', value: 50, w: 20 },
  { id: 'ship', label: 'FREE DELIVERY', type: 'ship', value: 0, w: 16 }, { id: 'p10', label: '10% OFF', type: 'percent', value: 10, w: 14 },
  { id: 'pts', label: '+100 POINTS', type: 'points', value: 100, w: 14 }, { id: 'f100', label: '₹100 OFF', type: 'flat', value: 100, w: 6 },
  { id: 'none', label: 'TRY AGAIN', type: 'none', value: 0, w: 6 }, { id: 'p15', label: '15% OFF', type: 'percent', value: 15, w: 4 },
];
export const QUIZ_ANSWERS = [1, 2, 1, 0, 1]; // correct option index per question (kept server-side, never trusted from the client)
export const CHALLENGES = [
  { id: 'ch1', points: 100, en: 'Place an order of ₹1,000+' }, { id: 'ch2', points: 60, en: 'Join a Food Club' }, { id: 'ch3', points: 50, en: 'Complete the Eco Quiz' },
  { id: 'ch4', points: 80, en: 'Start a subscription' }, { id: 'ch5', points: 40, en: 'Review a seller' },
];
export const ECO_PER_ORDER_KG = 0.06;

export async function ensure(c, uid) { await c.query('INSERT INTO user_rewards(user_id) VALUES ($1) ON CONFLICT DO NOTHING', [uid]); }
/** Ledger entry + balance change in one statement pair. dedupeKey makes the grant idempotent (unique per user). Returns false if already granted. */
export async function addPoints(c, uid, delta, reason, dedupeKey = null, meta = null) {
  await ensure(c, uid);
  const ins = await c.query('INSERT INTO reward_transactions(user_id,kind,delta,reason,dedupe_key,meta) VALUES ($1,\'points\',$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id', [uid, delta, reason, dedupeKey, meta && JSON.stringify(meta)]);
  if (!ins.rowCount) return false;
  const r = await c.query('UPDATE user_rewards SET points=points+$2 WHERE user_id=$1 AND points+$2>=0 RETURNING points', [uid, delta]);
  if (!r.rowCount) throw new HttpError(400, 'Not enough points', 'POINTS_LOW');
  return true;
}
export async function addSpin(c, uid, delta, reason, dedupeKey = null) {
  await ensure(c, uid);
  const ins = await c.query('INSERT INTO reward_transactions(user_id,kind,delta,reason,dedupe_key) VALUES ($1,\'spin\',$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id', [uid, delta, reason, dedupeKey]);
  if (!ins.rowCount) return false;
  const r = await c.query('UPDATE user_rewards SET spins=spins+$2 WHERE user_id=$1 AND spins+$2>=0 RETURNING spins', [uid, delta]);
  if (!r.rowCount) throw new HttpError(400, 'No spins available', 'NO_SPINS');
  return true;
}
export async function grantCoupon(c, uid, { prefix, type, value, max = 0, min = 0, en, hi }) {
  const code = `${prefix}-${rid('', 6)}`;
  await c.query('INSERT INTO coupons(code,type,value,max_discount,min_purchase,owner_user_id,label_en,label_hi,per_user_limit,usage_limit) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1,1)', [code, type, value, max, min, uid, en, hi || en]);
  return code;
}
/** Called exactly once per order when it becomes paid (online) or is delivered (COD). */
export async function onOrderSettled(c, orderId) {
  const o = (await c.query('UPDATE orders SET rewards_granted=TRUE WHERE id=$1 AND rewards_granted=FALSE RETURNING user_id,total', [orderId])).rows[0];
  if (!o) return null;
  const earned = Math.floor(o.total / 10); const spin = o.total >= 1000;
  await addPoints(c, o.user_id, earned, 'order', `order:${orderId}`);
  if (spin) await addSpin(c, o.user_id, 1, 'order', `order-spin:${orderId}`);
  await c.query('INSERT INTO eco_contributions(user_id,kind,amount,ref) VALUES ($1,\'plastic_saved_kg\',$2,$3) ON CONFLICT DO NOTHING', [o.user_id, ECO_PER_ORDER_KG, `order:${orderId}`]);
  return { earned, spin };
}
export const profile = async (uid) => {
  await ensure({ query: q }, uid);
  const r = (await q('SELECT points,spins,quiz_done FROM user_rewards WHERE user_id=$1', [uid])).rows[0];
  const claimed = (await q('SELECT challenge_id FROM challenge_claims WHERE user_id=$1', [uid])).rows.map((x) => x.challenge_id);
  const mine = (await q('SELECT code FROM coupons WHERE owner_user_id=$1 AND active AND uses=0 AND (expires_at IS NULL OR expires_at>now()) AND (usage_limit IS NULL OR uses<usage_limit)', [uid])).rows.map((x) => x.code);
  const history = (await q('SELECT kind,delta,reason,created_at FROM reward_transactions WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50', [uid])).rows;
  return { points: r.points, spins: r.spins, quizDone: r.quiz_done, claimed, myCoupons: mine, history };
};
