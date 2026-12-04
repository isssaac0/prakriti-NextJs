import { tx, q } from '../db.js';
import { HttpError } from '../lib.js';
import { createPayment, createRefund } from './payments.js';

const LIVE = ['pending', 'active', 'confirmed'];
export async function joinClub(user, clubId) {
  const mid = await tx(async (c) => {
    const club = (await c.query('SELECT * FROM food_clubs WHERE id=$1 FOR UPDATE', [clubId])).rows[0]; // row lock serialises concurrent joins
    if (!club) throw new HttpError(404, 'Club not found', 'NOT_FOUND');
    if (club.status !== 'OPEN') throw new HttpError(409, 'This club is closed', 'CLUB_CLOSED');
    if (new Date(club.closes_at) <= new Date()) throw new HttpError(409, 'This club has passed its deadline', 'CLUB_EXPIRED');
    const pending = (await c.query('SELECT count(*)::int n FROM club_memberships WHERE club_id=$1 AND status=\'pending\'', [clubId])).rows[0].n;
    if (club.members + pending >= club.target) throw new HttpError(409, 'This club is full', 'CLUB_FULL');
    try { return (await c.query('INSERT INTO club_memberships(club_id,user_id,amount) VALUES ($1,$2,$3) RETURNING id', [clubId, user.id, club.price])).rows[0]; }
    catch (e) { if (e.code === '23505') throw new HttpError(409, 'You are already in this club', 'ALREADY_MEMBER'); throw e; }
  });
  const club = (await q('SELECT price FROM food_clubs WHERE id=$1', [clubId])).rows[0];
  try {
    const pay = await createPayment({ purpose: 'CLUB', refId: mid.id, userId: user.id, amount: club.price });
    await q('UPDATE club_memberships SET payment_id=$2 WHERE id=$1', [mid.id, pay.paymentId]);
    return { membershipId: mid.id, payment: pay };
  } catch (e) { await q('UPDATE club_memberships SET status=\'cancelled\' WHERE id=$1', [mid.id]); throw e; }
}

export async function createClub(user, { pid, title_en, title_hi, area, target, price, days, closesAt, qtyPerMember = 1, enforceMoq = false }) {
  const p = (await q('SELECT id, seller_id, stock, price FROM products WHERE id=$1 AND active', [pid])).rows[0];
  if (!p) throw new HttpError(404, 'Product not found', 'NOT_FOUND');
  const offer = (await q('SELECT farmer_id, moq, stock, price FROM farmer_offers WHERE product_id=$1 AND active LIMIT 1', [pid])).rows[0];
  const farmerId = offer?.farmer_id || (p.seller_id?.startsWith('f') ? p.seller_id : null);
  const moq = offer?.moq || (farmerId ? 10 : null);
  let finalPrice = price;
  if (enforceMoq) {
    if (!farmerId) throw new HttpError(400, 'Please choose a farmer-listed produce item with bulk MOQ', 'FARMER_PRODUCT_REQUIRED');
    const pooled = target * qtyPerMember;
    if (moq && pooled < moq) throw new HttpError(400, `Pooled quantity (${pooled}) must meet the farmer MOQ (${moq})`, 'MOQ_NOT_MET');
    const avail = offer ? offer.stock : p.stock;
    if (avail > 0 && pooled > avail) throw new HttpError(409, `Only ${avail} units available from the farmer`, 'OUT_OF_STOCK');
    const unitRate = offer ? offer.price : p.price;
    finalPrice = Math.round(unitRate * qtyPerMember * 100) / 100;
  }
  let closeDate = null;
  if (closesAt !== undefined && closesAt !== null) {
    const dt = new Date(closesAt);
    const ms = dt.getTime() - Date.now();
    if (Number.isNaN(dt.getTime()) || ms < 30 * 60 * 1000 || ms > 31 * 86400 * 1000) {
      throw new HttpError(400, 'Closing date & time must be between 30 minutes and 30 days from now', 'INVALID_CLOSES_AT');
    }
    closeDate = dt.toISOString();
  }
  const id = 'c-' + Math.random().toString(36).slice(2, 8);
  if (closeDate) {
    await q('INSERT INTO food_clubs(id,product_id,farmer_id,qty_per_member,moq_units,title_en,title_hi,area,host_user_id,host_name,target,price,closes_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::timestamptz)', [id, pid, farmerId, qtyPerMember, moq, title_en, title_hi || title_en, area, user.id, user.name, target, finalPrice, closeDate]);
  } else {
    await q('INSERT INTO food_clubs(id,product_id,farmer_id,qty_per_member,moq_units,title_en,title_hi,area,host_user_id,host_name,target,price,closes_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, now() + ($13 || \' days\')::interval)', [id, pid, farmerId, qtyPerMember, moq, title_en, title_hi || title_en, area, user.id, user.name, target, finalPrice, String(days)]);
  }
  return id;
}

/** Allows the club host (or admin) to cancel/delete a club when no other users hold active payments in it. Auto-refunds host's own active share first if present. */
export async function deleteClub(user, clubId) {
  const club = (await q('SELECT * FROM food_clubs WHERE id=$1', [clubId])).rows[0];
  if (!club || club.status === 'CANCELLED') throw new HttpError(404, 'Club not found', 'NOT_FOUND');
  if (club.host_user_id !== user.id && user.role !== 'ADMIN') throw new HttpError(403, 'Only the host of this club can delete it', 'FORBIDDEN');
  if (club.status === 'SUCCESSFUL') throw new HttpError(409, 'Completed clubs cannot be deleted', 'CLUB_COMPLETED');
  const others = (await q("SELECT count(*)::int n FROM club_memberships WHERE club_id=$1 AND status IN ('active','confirmed') AND user_id<>$2", [clubId, user.id])).rows[0].n;
  if (others > 0) throw new HttpError(409, 'Cannot delete while other members have active payments in this club', 'HAS_OTHER_MEMBERS');
  const hostActive = (await q("SELECT id FROM club_memberships WHERE club_id=$1 AND user_id=$2 AND status='active'", [clubId, user.id])).rows[0];
  let refunded = null;
  if (hostActive) refunded = await refundMembership(user, hostActive.id);
  await tx(async (c) => {
    await c.query("UPDATE club_memberships SET status='cancelled' WHERE club_id=$1 AND status='pending'", [clubId]);
    await c.query("UPDATE food_clubs SET status='CANCELLED', members=0 WHERE id=$1", [clubId]);
  });
  return { deleted: true, id: clubId, refunded };
}

/** Closes clubs past their deadline: full -> SUCCESSFUL; otherwise FAILED and every paid member is credited to their Vault. Safe to call repeatedly / concurrently. */
export async function settleClubs() {
  const ids = (await q('SELECT id FROM food_clubs WHERE status IN (\'OPEN\',\'FILLED\') AND closes_at <= now()')).rows;
  let n = 0;
  for (const { id } of ids) {
    await tx(async (c) => {
      const club = (await c.query('SELECT * FROM food_clubs WHERE id=$1 AND status IN (\'OPEN\',\'FILLED\') FOR UPDATE', [id])).rows[0];
      if (!club) return;
      await c.query('UPDATE club_memberships SET status=\'cancelled\' WHERE club_id=$1 AND status=\'pending\'', [id]); // unpaid slots lapse
      const paid = (await c.query('SELECT * FROM club_memberships WHERE club_id=$1 AND status IN (\'active\',\'confirmed\') FOR UPDATE', [id])).rows;
      const total = Math.max(club.members || 0, paid.length);
      if (club.status === 'FILLED' || total >= club.target) {
        await c.query('UPDATE club_memberships SET status=\'confirmed\' WHERE club_id=$1 AND status=\'active\'', [id]);
        await c.query('UPDATE food_clubs SET status=\'SUCCESSFUL\', members=$2 WHERE id=$1', [id, total]);
      } else {
        for (const m of paid) {
          await c.query('UPDATE club_memberships SET status=\'credited\' WHERE id=$1', [m.id]);
          await c.query('INSERT INTO club_transactions(user_id,club_id,type,amount,note) VALUES ($1,$2,\'credit\',$3,$4)', [m.user_id, id, m.amount, `${club.title_en} did not reach ${club.target} members`]);
        }
        await c.query('UPDATE food_clubs SET status=\'FAILED\' WHERE id=$1', [id]);
      }
      n++;
    });
  }
  return n;
}

export async function vaultOf(uid) {
  const h = (await q('SELECT id,type,amount,club_id,ref,note,created_at FROM club_transactions WHERE user_id=$1 ORDER BY created_at DESC', [uid])).rows;
  return { balance: Math.round(h.reduce((s, x) => s + x.amount, 0) * 100) / 100, history: h.map((x) => ({ id: x.id, type: x.type, amount: x.amount, clubId: x.club_id, ts: new Date(x.created_at).getTime(), ref: x.ref, note: x.note })) };
}

/** Refund to the ORIGINAL payment method. active = still pending the club goal; credited = money sitting in the Vault. confirmed = goal reached, no refund. */
export async function refundMembership(user, mid) {
  return tx(async (c) => {
    const m = (await c.query('SELECT * FROM club_memberships WHERE id=$1 AND user_id=$2 FOR UPDATE', [mid, user.id])).rows[0];
    if (!m) throw new HttpError(404, 'Membership not found', 'NOT_FOUND');
    if (m.status === 'confirmed') throw new HttpError(409, 'Club goal reached — your order is confirmed, so it can no longer be refunded', 'CONFIRMED');
    if (!['active', 'credited'].includes(m.status)) throw new HttpError(409, m.status === 'refunded' ? 'Already refunded' : 'Nothing to refund', 'NOT_REFUNDABLE');
    const pay = (await c.query('SELECT * FROM payments WHERE id=$1 FOR UPDATE', [m.payment_id])).rows[0];
    if (!pay || pay.status !== 'PAID' || !pay.rz_payment_id) throw new HttpError(409, 'No captured payment to refund', 'NOT_REFUNDABLE');
    const from = m.status === 'active' ? 'club' : 'vault';
    if (from === 'vault') {
      const bal = (await c.query('SELECT COALESCE(sum(amount),0) b FROM club_transactions WHERE user_id=$1', [user.id])).rows[0].b;
      if (bal < m.amount) throw new HttpError(409, 'Vault balance is lower than this credit', 'VAULT_LOW');
    }
    const rf = await createRefund(pay.rz_payment_id, Math.round(m.amount * 100), { membership: mid });
    await c.query('INSERT INTO refunds(payment_id,amount,rz_refund_id,reason,requested_by) VALUES ($1,$2,$3,$4,$5)', [pay.id, m.amount, rf.id, 'Food club refund', user.id]);
    await c.query('UPDATE payments SET status=\'REFUNDED\' WHERE id=$1', [pay.id]);
    await c.query('UPDATE club_memberships SET status=\'refunded\', refund=$2 WHERE id=$1', [mid, JSON.stringify({ ref: rf.id, to: pay.method || 'original method', at: Date.now(), from })]);
    if (from === 'vault') await c.query('INSERT INTO club_transactions(user_id,club_id,type,amount,ref,note) VALUES ($1,$2,\'refund\',$3,$4,$5)', [user.id, m.club_id, -m.amount, rf.id, 'Refund to original payment method']);
    else await c.query('UPDATE food_clubs SET members=GREATEST(0,members-1), status=CASE WHEN status=\'FILLED\' THEN \'OPEN\' ELSE status END WHERE id=$1', [m.club_id]);
    return { ref: rf.id, amount: m.amount, method: pay.method || 'original method', from };
  });
}
