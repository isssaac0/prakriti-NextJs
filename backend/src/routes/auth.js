import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { q, tx } from '../db.js';
import { ah, ok, parse, HttpError, signToken, auth, rid } from '../lib.js';
import { config } from '../config.js';

export const r = Router();
const pwd = z.string().min(8, 'Password must be at least 8 characters').max(72).refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Password needs a letter and a number');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const DUMMY = bcrypt.hashSync('not-a-real-password', 10); // equalises timing for unknown emails
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role.toLowerCase(), city: u.city, phone: u.phone, status: u.status, emailVerified: u.email_verified, sellerId: u.seller_id || undefined, farmerId: u.farmer_id || undefined });
const load = async (id) => (await q('SELECT u.*,(SELECT id FROM seller_profiles WHERE user_id=u.id) seller_id,(SELECT id FROM farmer_profiles WHERE user_id=u.id) farmer_id FROM users u WHERE u.id=$1', [id])).rows[0];

r.post('/register', ah(async (req, res) => {
  const b = parse(z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(120), password: pwd, role: z.enum(['CUSTOMER', 'SELLER', 'FARMER']).default('CUSTOMER'), city: z.string().trim().max(60).optional() }), req.body);
  const hash = await bcrypt.hash(b.password, 10);
  const status = b.role === 'CUSTOMER' ? 'active' : 'pending'; // sellers/farmers need admin approval; ADMIN can never be self-registered
  const user = await tx(async (c) => {
    const u = (await c.query('INSERT INTO users(name,email,password_hash,role,status,city) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [b.name, b.email, hash, b.role, status, b.city || null])).rows[0];
    if (b.role === 'SELLER') await c.query('INSERT INTO seller_profiles(id,user_id,name,owner,city) VALUES ($1,$2,$3,$3,$4)', [rid('s-'), u.id, b.name, b.city || null]);
    if (b.role === 'FARMER') await c.query('INSERT INTO farmer_profiles(id,user_id,name,village) VALUES ($1,$2,$3,$4)', [rid('f-'), u.id, b.name, b.city || null]);
    return u;
  }).catch((e) => { if (e.code === '23505') throw new HttpError(409, 'An account with this email already exists', 'EMAIL_TAKEN'); throw e; });
  const tok = crypto.randomBytes(24).toString('hex');
  await q('INSERT INTO email_verification_tokens(user_id,token_hash,expires_at) VALUES ($1,$2, now()+interval \'2 days\')', [user.id, sha(tok)]);
  const u = await load(user.id);
  ok(res, { token: signToken(u), user: pub(u), ...(config.prod ? {} : { devVerifyToken: tok }) }, 201);
}));

r.post('/login', ah(async (req, res) => {
  const b = parse(z.object({ email: z.string().trim().email(), password: z.string().min(1).max(72), role: z.enum(['CUSTOMER', 'SELLER', 'FARMER', 'ADMIN']).optional() }), req.body);
  const row = (await q('SELECT * FROM users WHERE lower(email)=lower($1)', [b.email])).rows[0];
  const good = await bcrypt.compare(b.password, row?.password_hash || DUMMY);
  if (!row || !good || (b.role && row.role !== b.role) || (row.role === 'ADMIN' && b.role !== 'ADMIN')) throw new HttpError(401, 'Incorrect email or password', 'BAD_CREDENTIALS');
  if (row.status === 'suspended') throw new HttpError(403, 'This account is suspended', 'SUSPENDED');
  const u = await load(row.id); ok(res, { token: signToken(u), user: pub(u) });
}));

// Development-only one-click login for the seeded demo accounts. Hard-disabled in production.
r.post('/demo-login', ah(async (req, res) => {
  if (!config.demo) throw new HttpError(404, 'Not found', 'NOT_FOUND');
  const { role } = parse(z.object({ role: z.enum(['CUSTOMER', 'SELLER', 'FARMER', 'ADMIN']) }), req.body);
  const email = { CUSTOMER: 'aarav@example.in', SELLER: 'kheti@example.in', FARMER: 'gurmeet@example.in', ADMIN: 'admin@prakriti.in' }[role];
  const row = (await q('SELECT id FROM users WHERE email=$1', [email])).rows[0];
  if (!row) throw new HttpError(404, 'Demo data not seeded — run `npm run seed`', 'NOT_SEEDED');
  const u = await load(row.id); ok(res, { token: signToken(u), user: pub(u) });
}));

r.get('/me', auth(), (req, res) => ok(res, { user: pub(req.user) }));

r.post('/forgot-password', ah(async (req, res) => {
  const { email } = parse(z.object({ email: z.string().email() }), req.body);
  const u = (await q('SELECT id FROM users WHERE lower(email)=lower($1)', [email])).rows[0]; let devToken;
  if (u) { const tok = crypto.randomBytes(24).toString('hex'); await q('INSERT INTO password_reset_tokens(user_id,token_hash,expires_at) VALUES ($1,$2, now()+interval \'1 hour\')', [u.id, sha(tok)]); if (!config.prod) devToken = tok; }
  ok(res, { message: 'If that email exists, a reset link has been sent.', ...(devToken ? { devToken } : {}) }); // identical response either way: no account enumeration
}));
r.post('/reset-password', ah(async (req, res) => {
  const b = parse(z.object({ token: z.string().min(10), password: pwd }), req.body);
  const hash = await bcrypt.hash(b.password, 10);
  const done = await tx(async (c) => {
    const t = (await c.query('UPDATE password_reset_tokens SET used_at=now() WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now() RETURNING user_id', [sha(b.token)])).rows[0];
    if (!t) return false; await c.query('UPDATE users SET password_hash=$2 WHERE id=$1', [t.user_id, hash]); return true;
  });
  if (!done) throw new HttpError(400, 'This reset link is invalid or expired', 'BAD_TOKEN');
  ok(res, { message: 'Password updated' });
}));
r.post('/verify-email', ah(async (req, res) => {
  const { token } = parse(z.object({ token: z.string().min(10) }), req.body);
  const t = (await q('UPDATE email_verification_tokens SET used_at=now() WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now() RETURNING user_id', [sha(token)])).rows[0];
  if (!t) throw new HttpError(400, 'This verification link is invalid or expired', 'BAD_TOKEN');
  await q('UPDATE users SET email_verified=TRUE WHERE id=$1', [t.user_id]); ok(res, { verified: true });
}));

export const users = Router();
users.use(auth());
users.patch('/me', ah(async (req, res) => {
  const b = parse(z.object({ name: z.string().trim().min(2).max(80).optional(), city: z.string().trim().max(60).optional(), phone: z.string().regex(/^[6-9]\d{9}$/).optional() }).strict(), req.body); // `.strict()` rejects role/status etc.
  await q('UPDATE users SET name=COALESCE($2,name), city=COALESCE($3,city), phone=COALESCE($4,phone) WHERE id=$1', [req.user.id, b.name, b.city, b.phone]);
  ok(res, { user: pub(await load(req.user.id)) });
}));
users.get('/me/addresses', ah(async (req, res) => ok(res, (await q('SELECT id,name,phone,line,city,state,pin FROM addresses WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id])).rows)));
users.post('/me/addresses', ah(async (req, res) => {
  const b = parse(z.object({ name: z.string().trim().min(2), phone: z.string().regex(/^[6-9]\d{9}$/), line: z.string().trim().min(6), city: z.string().min(2), state: z.string().min(2), pin: z.string().regex(/^[1-9]\d{5}$/) }), req.body);
  const a = (await q('INSERT INTO addresses(user_id,name,phone,line,city,state,pin) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id', [req.user.id, b.name, b.phone, b.line, b.city, b.state, b.pin])).rows[0];
  ok(res, { id: a.id }, 201);
}));
users.delete('/me/addresses/:id', ah(async (req, res) => { await q('DELETE FROM addresses WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]); ok(res, { deleted: true }); }));
