import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { q } from '../db.js';
import { ah, ok, parse, HttpError, auth, role, approved, rid, audit } from '../lib.js';
import { config } from '../config.js';
import { GALLERY } from '../gallery.js';
import { razorpayEnabled, fakePaymentsEnabled } from '../services/razorpay.js';

export const r = Router();
const prodShape = (p) => ({ id: p.id, en: p.en, hi: p.hi, cat: p.category_id, price: p.price, unit: p.unit, emoji: p.emoji, seller: p.seller_id, origin: p.origin, tags: p.tags, rating: p.rating, stock: p.stock, badge: p.badge || undefined, featured: p.featured, images: p.images || [] });
const offerShape = (o) => ({ fid: o.farmer_id, price: o.price, moq: o.moq, days: o.days, stock: o.stock, active: o.active });
const listProducts = async (where = 'TRUE', params = []) => (await q(`SELECT p.*, COALESCE((SELECT array_agg(url ORDER BY position) FROM product_images i WHERE i.product_id=p.id),'{}') images FROM products p WHERE p.active AND ${where} ORDER BY p.created_at, p.id`, params)).rows.map(prodShape);
const profile = (s, f) => ({ id: s.id, name: s.name, owner: s.owner, city: s.city, village: s.village, state: s.state, acres: s.acres, crops: s.crops, since: s.since, hue: s.hue, bio: { en: s.bio_en, hi: s.bio_hi }, rating: s.rating, count: s.count, kind: f });

/** One public call that hydrates the storefront. */
r.get('/bootstrap', auth(false), ah(async (req, res) => {
  const [products, cats, offers, clubs, sellers, farmers, reviews, coupons] = await Promise.all([
    listProducts(), q('SELECT * FROM categories'), q('SELECT * FROM farmer_offers'), q('SELECT * FROM food_clubs ORDER BY created_at DESC'),
    q('SELECT * FROM seller_profiles'), q('SELECT * FROM farmer_profiles'),
    q('SELECT id,target_id,rating,text,author,city,verified,created_at FROM reviews ORDER BY created_at DESC LIMIT 500'),
    q('SELECT * FROM coupons WHERE owner_user_id IS NULL AND active AND (expires_at IS NULL OR expires_at>now()) ORDER BY created_at'),
  ]);
  ok(res, {
    config: { demo: config.demo, razorpay: razorpayEnabled() || fakePaymentsEnabled(), fakePayments: fakePaymentsEnabled(), razorpayKeyId: config.razorpay.keyId || null },
    products, categories: cats.rows,
    offers: Object.fromEntries(offers.rows.map((o) => [o.product_id, offerShape(o)])),
    clubs: clubs.rows.map(clubShape),
    sellers: sellers.rows.map((s) => profile(s, 'seller')), farmers: farmers.rows.map((f) => profile(f, 'farmer')),
    reviews: reviews.rows.map((x) => ({ id: x.id, sellerId: x.target_id, rating: x.rating, text: x.text, user: x.author, city: x.city, verified: x.verified, date: new Date(x.created_at).toISOString().slice(0, 10) })),
    coupons: coupons.rows.map(couponShape),
  });
}));
export const couponShape = (c) => ({ code: c.code, type: c.type, value: c.value, max: c.max_discount, min: c.min_purchase, active: c.active, uses: c.uses, label: { en: c.label_en, hi: c.label_hi || c.label_en } });
export const clubShape = (c) => ({ id: c.id, pid: c.product_id, title: { en: c.title_en, hi: c.title_hi }, area: c.area, host: c.host_name, target: c.target, members: c.members, price: c.price, closesAt: new Date(c.closes_at).getTime(), status: { OPEN: 'open', FILLED: 'filled', SUCCESSFUL: 'success', FAILED: 'failed', EXPIRED: 'failed', CANCELLED: 'failed' }[c.status] });

r.get('/products', ah(async (req, res) => {
  const f = parse(z.object({ cat: z.string().optional(), q: z.string().max(60).optional(), seller: z.string().optional(), featured: z.enum(['true', 'false']).optional(), sort: z.enum(['price_asc', 'price_desc', 'rating', 'new']).optional() }), req.query);
  const w = ['TRUE']; const p = [];
  if (f.cat) { p.push(f.cat); w.push(`p.category_id=$${p.length}`); }
  if (f.seller) { p.push(f.seller); w.push(`p.seller_id=$${p.length}`); }
  if (f.featured) w.push(`p.featured=${f.featured}`);
  if (f.q) { p.push(`%${f.q}%`); w.push(`(p.en ILIKE $${p.length} OR p.hi ILIKE $${p.length} OR p.origin ILIKE $${p.length})`); }
  let list = await listProducts(w.join(' AND '), p);
  const s = f.sort; if (s === 'price_asc') list.sort((a, b) => a.price - b.price); else if (s === 'price_desc') list.sort((a, b) => b.price - a.price); else if (s === 'rating') list.sort((a, b) => b.rating - a.rating);
  ok(res, list);
}));
r.get('/products/:id', ah(async (req, res) => {
  const [p] = await listProducts('p.id=$1', [req.params.id]); if (!p) throw new HttpError(404, 'Product not found', 'NOT_FOUND');
  const o = (await q('SELECT * FROM farmer_offers WHERE product_id=$1 AND active', [p.id])).rows[0];
  const certs = (await q('SELECT name FROM product_certifications WHERE product_id=$1', [p.id])).rows.map((x) => x.name);
  ok(res, { ...p, offer: o ? offerShape(o) : null, certifications: certs });
}));
r.get('/categories', ah(async (_req, res) => ok(res, (await q('SELECT * FROM categories')).rows)));
r.get('/sellers', ah(async (_req, res) => ok(res, (await q('SELECT * FROM seller_profiles')).rows.map((s) => profile(s, 'seller')))));
r.get('/farmers', ah(async (_req, res) => ok(res, (await q('SELECT * FROM farmer_profiles')).rows.map((s) => profile(s, 'farmer')))));

// ---------- seller / admin product management (ownership enforced server-side) ----------
const canEdit = (user, p) => user.role === 'ADMIN' || (user.role === 'SELLER' && user.seller_id && p.seller_id === user.seller_id);
const sellerOf = (req) => (req.user.role === 'ADMIN' ? req.body.sellerId : req.user.seller_id);
r.post('/products', auth(), role('SELLER', 'ADMIN'), approved, ah(async (req, res) => {
  const b = parse(z.object({ en: z.string().trim().min(3).max(80), hi: z.string().trim().max(80).optional(), cat: z.string(), price: z.number().positive().max(1e6), unit: z.string().max(20), emoji: z.string().refine((e) => GALLERY.has(e), 'Pick a cover image from the gallery').optional(), origin: z.string().max(80).optional(), stock: z.number().int().min(0).max(1e6).default(0), badge: z.string().max(30).optional(), tags: z.array(z.string()).max(8).default([]), sellerId: z.string().optional() }), req.body);
  const sid = sellerOf(req); if (!sid) throw new HttpError(400, 'No seller profile', 'NO_SELLER');
  const id = rid('p-', 8).toLowerCase();
  await q('INSERT INTO products(id,en,hi,category_id,price,unit,emoji,seller_id,origin,tags,stock,badge) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)', [id, b.en, b.hi || b.en, b.cat, b.price, b.unit, b.emoji || '🧺', sid, b.origin || null, b.tags, b.stock, b.badge || null]);
  ok(res, (await listProducts('p.id=$1', [id]))[0], 201);
}));
r.patch('/products/:id', auth(), role('SELLER', 'ADMIN'), approved, ah(async (req, res) => {
  const b = parse(z.object({ price: z.number().positive().max(1e6).optional(), stock: z.number().int().min(0).max(1e6).optional(), en: z.string().min(3).max(80).optional(), badge: z.string().max(30).nullable().optional(), featured: z.boolean().optional() }).strict(), req.body);
  const p = (await q('SELECT * FROM products WHERE id=$1 AND active', [req.params.id])).rows[0]; if (!p) throw new HttpError(404, 'Product not found', 'NOT_FOUND');
  if (!canEdit(req.user, p)) throw new HttpError(403, 'You can only change your own products', 'FORBIDDEN');
  if (b.featured !== undefined && req.user.role !== 'ADMIN') throw new HttpError(403, 'Only admins can feature products', 'FORBIDDEN');
  await q('UPDATE products SET price=COALESCE($2,price), stock=COALESCE($3,stock), en=COALESCE($4,en), badge=CASE WHEN $5::boolean THEN $6 ELSE badge END, featured=COALESCE($7,featured) WHERE id=$1', [p.id, b.price, b.stock, b.en, 'badge' in b, b.badge ?? null, b.featured]);
  if (req.user.role === 'ADMIN') await audit(null, req.user.id, 'product.update', p.id, b);
  ok(res, (await listProducts('p.id=$1', [p.id]))[0]);
}));
r.delete('/products/:id', auth(), role('SELLER', 'ADMIN'), approved, ah(async (req, res) => {
  const p = (await q('SELECT * FROM products WHERE id=$1 AND active', [req.params.id])).rows[0]; if (!p) throw new HttpError(404, 'Product not found', 'NOT_FOUND');
  if (!canEdit(req.user, p)) throw new HttpError(403, 'You can only delist your own products', 'FORBIDDEN');
  await q('UPDATE products SET active=FALSE WHERE id=$1', [p.id]); // soft delete keeps order history intact
  if (req.user.role === 'ADMIN') await audit(null, req.user.id, 'product.delist', p.id);
  ok(res, { delisted: true });
}));
const up = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_q, f, cb) => cb(null, /^image\/(png|jpe?g|webp)$/.test(f.mimetype)) });
r.post('/products/:id/images', auth(), role('SELLER', 'ADMIN'), approved, up.single('image'), ah(async (req, res) => {
  if (!config.cloudinaryConfigured) throw new HttpError(503, 'Image uploads are not configured (set CLOUDINARY_URL).', 'UPLOADS_NOT_CONFIGURED');
  const p = (await q('SELECT * FROM products WHERE id=$1 AND active', [req.params.id])).rows[0]; if (!p) throw new HttpError(404, 'Product not found', 'NOT_FOUND');
  if (!canEdit(req.user, p)) throw new HttpError(403, 'You can only change your own products', 'FORBIDDEN');
  if (!req.file) throw new HttpError(400, 'Attach a PNG/JPEG/WebP image (max 5 MB) as field "image"', 'NO_FILE');
  const { v2: cloudinary } = await import('cloudinary');
  const out = await new Promise((resolve, reject) => cloudinary.uploader.upload_stream({ folder: 'prakriti/products' }, (e, r2) => (e ? reject(e) : resolve(r2))).end(req.file.buffer));
  await q('INSERT INTO product_images(product_id,url) VALUES ($1,$2)', [p.id, out.secure_url]); ok(res, { url: out.secure_url }, 201);
}));

// ---------- farmer ----------
export const farmers = Router();
farmers.use(auth(), role('FARMER', 'ADMIN'));
const fid = (req) => req.user.farmer_id;
farmers.get('/me/harvests', ah(async (req, res) => ok(res, (await q('SELECT id,crop,qty,price,loc,status FROM harvests WHERE farmer_id=$1 ORDER BY created_at DESC', [fid(req)])).rows)));
farmers.post('/me/harvests', approved, ah(async (req, res) => {
  const b = parse(z.object({ crop: z.string().trim().min(2).max(60), qty: z.number().int().positive().max(1e7), price: z.number().positive().max(1e6), loc: z.string().max(80).optional(), status: z.enum(['Ready', 'Harvesting', 'Growing']).default('Ready') }), req.body);
  if (!fid(req)) throw new HttpError(403, 'Farmers only', 'FORBIDDEN'); const id = rid('h');
  await q('INSERT INTO harvests(id,farmer_id,crop,qty,price,loc,status) VALUES ($1,$2,$3,$4,$5,$6,$7)', [id, fid(req), b.crop, b.qty, b.price, b.loc || null, b.status]); ok(res, { id, ...b }, 201);
}));
farmers.get('/me/offers', ah(async (req, res) => ok(res, Object.fromEntries((await q('SELECT * FROM farmer_offers WHERE farmer_id=$1', [fid(req)])).rows.map((o) => [o.product_id, offerShape(o)])))));
farmers.put('/me/offers/:pid', approved, ah(async (req, res) => {
  const b = parse(z.object({ price: z.number().positive().max(1e6).optional(), moq: z.number().int().min(1).max(1e5).optional(), stock: z.number().int().min(0).max(1e7).optional(), days: z.string().max(10).optional(), active: z.boolean().optional() }).strict(), req.body);
  if (!fid(req)) throw new HttpError(403, 'Farmers only', 'FORBIDDEN');
  const p = (await q('SELECT id FROM products WHERE id=$1 AND active', [req.params.pid])).rows[0]; if (!p) throw new HttpError(404, 'Product not found', 'NOT_FOUND');
  const ex = (await q('SELECT farmer_id FROM farmer_offers WHERE product_id=$1', [p.id])).rows[0];
  if (ex && ex.farmer_id !== fid(req)) throw new HttpError(403, 'This offer belongs to another farmer', 'FORBIDDEN');
  if (!ex && (!b.price || !b.moq)) throw new HttpError(400, 'price and moq are required to create an offer', 'VALIDATION');
  await q(`INSERT INTO farmer_offers(product_id,farmer_id,price,moq,days,stock,active) VALUES ($1,$2,$3,$4,COALESCE($5,'3–5'),COALESCE($6,0),COALESCE($7,TRUE))
    ON CONFLICT (product_id) DO UPDATE SET price=COALESCE($3,farmer_offers.price), moq=COALESCE($4,farmer_offers.moq), days=COALESCE($5,farmer_offers.days), stock=COALESCE($6,farmer_offers.stock), active=COALESCE($7,farmer_offers.active)`, [p.id, fid(req), b.price, b.moq, b.days, b.stock, b.active]);
  ok(res, offerShape((await q('SELECT * FROM farmer_offers WHERE product_id=$1', [p.id])).rows[0]));
}));
farmers.get('/me/requests', ah(async (req, res) => ok(res, (await q('SELECT id,buyer,city,crop,qty,offer,status,stage FROM buyer_requests WHERE farmer_id=$1', [fid(req)])).rows)));
farmers.post('/requests/:id/advance', approved, ah(async (req, res) => {
  const r2 = await q('UPDATE buyer_requests SET stage=stage+1 WHERE id=$1 AND farmer_id=$2 AND status=\'accepted\' AND stage<6 RETURNING stage', [req.params.id, fid(req)]);
  if (!r2.rowCount) throw new HttpError(409, 'This request cannot move to the next stage', 'BAD_STAGE');
  ok(res, { stage: r2.rows[0].stage });
}));
farmers.patch('/requests/:id', approved, ah(async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['accepted', 'declined']) }), req.body);
  const r2 = await q('UPDATE buyer_requests SET status=$2 WHERE id=$1 AND farmer_id=$3 AND status=\'pending\' RETURNING id', [req.params.id, status, fid(req)]);
  if (!r2.rowCount) throw new HttpError(404, 'Request not found or already answered', 'NOT_FOUND'); ok(res, { id: req.params.id, status });
}));
