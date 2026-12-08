import { Router } from 'express';
import { z } from 'zod';
import { q, tx } from '../db.js';
import { ah, ok, parse, HttpError, auth, role, audit, rid } from '../lib.js';
import { couponShape } from './catalog.js';

export const admin = Router(); admin.use(auth(), role('ADMIN'));
admin.get('/users', ah(async (_req, res) => {
  const rows = (await q(
    'SELECT id, name, email, role, status, city, deleted_at, created_at FROM users ORDER BY created_at',
  )).rows;
  ok(res, rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.deleted_at ? 'deleted' : u.email,
    role: u.role.toLowerCase(),
    status: u.status,
    deleted: Boolean(u.deleted_at),
    city: u.city,
    joined: new Date(u.created_at).toISOString().slice(0, 10),
  })));
}));
admin.patch('/users/:id/status', ah(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['active', 'pending', 'suspended']) }), req.body);
  if (req.params.id === req.user.id) throw new HttpError(400, 'You cannot change your own status', 'SELF');
  const r = await q('UPDATE users SET status=$2 WHERE id=$1 RETURNING id', [req.params.id, status]); if (!r.rowCount) throw new HttpError(404, 'User not found', 'NOT_FOUND');
  await audit(null, req.user.id, 'user.status', req.params.id, { status }); ok(res, { id: req.params.id, status });
}));
admin.get('/coupons', ah(async (_req, res) => ok(res, (await q('SELECT c.*, u.email owner_email FROM coupons c LEFT JOIN users u ON u.id=c.owner_user_id ORDER BY c.created_at DESC')).rows.map(couponShape))));
admin.post('/coupons', ah(async (req, res) => {
  const b = parse(z.object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,24}$/, 'Code must be 3–24 alphanumeric characters'),
    type: z.enum(['percent', 'flat', 'ship']),
    value: z.number().min(0).max(100000),
    max: z.number().min(0).default(0),
    min: z.number().min(0).default(0),
    usageLimit: z.number().int().positive().nullable().optional(),
    expiresAt: z.string().min(1).nullable().optional(),
    perUserLimit: z.number().int().min(0).default(1),
    ownerEmail: z.string().trim().email().optional(),
    label: z.object({ en: z.string().max(140), hi: z.string().max(140).optional() }).optional(),
  })
    .refine((c) => c.type === 'ship' || c.value > 0, 'Discount value must be greater than 0')
    .refine((c) => c.type !== 'percent' || c.value <= 100, 'Percent must be ≤ 100'), req.body);

  let exp = null;
  if (b.expiresAt) {
    const d = new Date(b.expiresAt);
    if (Number.isNaN(d.getTime())) throw new HttpError(400, 'Invalid expiry date', 'BAD_EXPIRY');
    if (d <= new Date()) throw new HttpError(400, 'Expiry date must be in the future', 'BAD_EXPIRY');
    exp = d.toISOString();
  }
  let ownerId = null;
  if (b.ownerEmail) {
    const u = (await q("SELECT id,role FROM users WHERE lower(email)=lower($1) AND status='active'", [b.ownerEmail])).rows[0];
    if (!u || u.role !== 'CUSTOMER') throw new HttpError(404, 'Active customer account not found for this email', 'USER_NOT_FOUND');
    ownerId = u.id;
  }
  const val = b.type === 'ship' ? 0 : b.value;
  const maxD = b.type === 'percent' ? b.max : 0;
  const perUser = ownerId ? 1 : b.perUserLimit;
  const usageLim = ownerId ? 1 : (b.usageLimit || null);
  try {
    const r = await q(
      'INSERT INTO coupons(code,type,value,max_discount,min_purchase,usage_limit,expires_at,per_user_limit,owner_user_id,label_en,label_hi) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *',
      [b.code, b.type, val, maxD, b.min, usageLim, exp, perUser, ownerId, b.label?.en || b.code, b.label?.hi || b.label?.en || b.code],
    );
    await audit(null, req.user.id, 'coupon.create', b.code, { ownerId, usageLim, perUser });
    ok(res, couponShape(r.rows[0]), 201);
  } catch (e) {
    if (e.code === '23505') throw new HttpError(409, `Coupon code ${b.code} already exists`, 'COUPON_EXISTS');
    throw e;
  }
}));
admin.patch('/coupons/:code/toggle', ah(async (req, res) => {
  const r = await q('UPDATE coupons SET active=NOT active WHERE code=$1 RETURNING active', [req.params.code.toUpperCase()]); if (!r.rowCount) throw new HttpError(404, 'Coupon not found', 'NOT_FOUND');
  await audit(null, req.user.id, 'coupon.toggle', req.params.code, { active: r.rows[0].active }); ok(res, { active: r.rows[0].active });
}));
admin.post('/coupons/:code/allot', ah(async (req, res) => {
  const b = parse(z.object({ email: z.string().trim().email() }), req.body);
  const src = (await q('SELECT * FROM coupons WHERE code=$1', [req.params.code.toUpperCase()])).rows[0];
  if (!src) throw new HttpError(404, 'Coupon not found', 'NOT_FOUND');
  const u = (await q("SELECT id,name,email,role FROM users WHERE lower(email)=lower($1) AND status='active'", [b.email])).rows[0];
  if (!u || u.role !== 'CUSTOMER') throw new HttpError(404, 'Active customer account not found for this email', 'USER_NOT_FOUND');
  const personalCode = `${src.code.slice(0, 12)}-${rid('', 5)}`;
  const r = await q(
    'INSERT INTO coupons(code,type,value,max_discount,min_purchase,usage_limit,expires_at,per_user_limit,owner_user_id,label_en,label_hi) VALUES ($1,$2,$3,$4,$5,1,$6,1,$7,$8,$9) RETURNING *',
    [personalCode, src.type, src.value, src.max_discount, src.min_purchase, src.expires_at, u.id, src.label_en, src.label_hi],
  );
  await audit(null, req.user.id, 'coupon.allot', personalCode, { from: src.code, to: u.email });
  ok(res, { coupon: couponShape({ ...r.rows[0], owner_email: u.email }), recipient: u.name }, 201);
}));
admin.delete('/coupons/:code', ah(async (req, res) => {
  const code = req.params.code.toUpperCase();
  await tx(async (c) => {
    const exists = (await c.query('SELECT code FROM coupons WHERE code=$1 FOR UPDATE', [code])).rows[0];
    if (!exists) throw new HttpError(404, 'Coupon not found', 'NOT_FOUND');
    await c.query('UPDATE carts SET coupon_code=NULL WHERE coupon_code=$1', [code]);
    await c.query('DELETE FROM coupon_redemptions WHERE code=$1', [code]);
    await c.query('DELETE FROM coupons WHERE code=$1', [code]);
    await audit(c, req.user.id, 'coupon.delete', code);
  });
  ok(res, { deleted: true, code });
}));
admin.get('/analytics', ah(async (_req, res) => {
  const t = (await q(`SELECT (SELECT COALESCE(sum(total),0) FROM orders WHERE status<>'CANCELLED' AND (payment_status='paid' OR payment_method='COD')) gmv,
    (SELECT count(*)::int FROM orders WHERE status<>'CANCELLED') orders, (SELECT count(*)::int FROM users) users,
    (SELECT count(*)::int FROM users WHERE role IN ('SELLER','FARMER') AND status='active') active_sellers, (SELECT count(*)::int FROM users WHERE status='pending') pending`)).rows[0];
  const byCat = (await q(`SELECT c.id,c.en, COALESCE(sum(i.price*i.qty),0) revenue FROM categories c LEFT JOIN products p ON p.category_id=c.id LEFT JOIN order_items i ON i.product_id=p.id AND EXISTS (SELECT 1 FROM orders o WHERE o.id=i.order_id AND o.status='ACTIVE') GROUP BY c.id,c.en ORDER BY c.id`)).rows;
  ok(res, { gmv: t.gmv, orders: t.orders, users: t.users, activeSellers: t.active_sellers, pendingApprovals: t.pending, revenueByCategory: byCat });
}));
admin.get('/settlements', ah(async (_req, res) => ok(res, (await q('SELECT * FROM seller_settlements ORDER BY created_at DESC LIMIT 200')).rows)));
admin.get('/logs', ah(async (_req, res) => ok(res, (await q('SELECT * FROM admin_logs ORDER BY created_at DESC LIMIT 200')).rows)));
