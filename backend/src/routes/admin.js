import { Router } from 'express';
import { z } from 'zod';
import { q } from '../db.js';
import { ah, ok, parse, HttpError, auth, role, audit } from '../lib.js';
import { couponShape } from './catalog.js';

export const admin = Router(); admin.use(auth(), role('ADMIN'));
admin.get('/users', ah(async (_req, res) => ok(res, (await q('SELECT id,name,email,role,status,city,created_at FROM users ORDER BY created_at')).rows.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role.toLowerCase(), status: u.status, city: u.city, joined: new Date(u.created_at).toISOString().slice(0, 10) })))));
admin.patch('/users/:id/status', ah(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['active', 'pending', 'suspended']) }), req.body);
  if (req.params.id === req.user.id) throw new HttpError(400, 'You cannot change your own status', 'SELF');
  const r = await q('UPDATE users SET status=$2 WHERE id=$1 RETURNING id', [req.params.id, status]); if (!r.rowCount) throw new HttpError(404, 'User not found', 'NOT_FOUND');
  await audit(null, req.user.id, 'user.status', req.params.id, { status }); ok(res, { id: req.params.id, status });
}));
admin.get('/coupons', ah(async (_req, res) => ok(res, (await q('SELECT * FROM coupons WHERE owner_user_id IS NULL ORDER BY created_at DESC')).rows.map(couponShape))));
admin.post('/coupons', ah(async (req, res) => {
  const b = parse(z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/), type: z.enum(['percent', 'flat', 'ship']), value: z.number().min(0).max(100000), max: z.number().min(0).default(0), min: z.number().min(0).default(0), usageLimit: z.number().int().positive().optional(), expiresAt: z.string().datetime().optional(), perUserLimit: z.number().int().min(1).default(1), label: z.object({ en: z.string().max(140), hi: z.string().max(140).optional() }).optional() }).refine((c) => c.type !== 'percent' || c.value <= 100, 'Percent must be ≤ 100'), req.body);
  await q('INSERT INTO coupons(code,type,value,max_discount,min_purchase,usage_limit,expires_at,per_user_limit,label_en,label_hi) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [b.code, b.type, b.value, b.max, b.min, b.usageLimit || null, b.expiresAt || null, b.perUserLimit, b.label?.en || b.code, b.label?.hi || b.label?.en || b.code]);
  await audit(null, req.user.id, 'coupon.create', b.code); ok(res, { code: b.code }, 201);
}));
admin.patch('/coupons/:code/toggle', ah(async (req, res) => {
  const r = await q('UPDATE coupons SET active=NOT active WHERE code=$1 AND owner_user_id IS NULL RETURNING active', [req.params.code.toUpperCase()]); if (!r.rowCount) throw new HttpError(404, 'Coupon not found', 'NOT_FOUND');
  await audit(null, req.user.id, 'coupon.toggle', req.params.code, { active: r.rows[0].active }); ok(res, { active: r.rows[0].active });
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
