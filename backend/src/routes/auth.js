import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { q, tx } from '../db.js';
import { ah, ok, parse, HttpError, signToken, auth, rid, normalizeIndiaState } from '../lib.js';
import { config } from '../config.js';
import { dispatchOtpEmail } from '../services/email.js';

export const r = Router();
const pwd = z.string().min(8, 'Password must be at least 8 characters').max(72).refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Password needs a letter and a number');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const OptIndiaState = z.string().trim().max(60).optional().transform((s, ctx) => {
  if (!s) return undefined;
  const norm = normalizeIndiaState(s);
  if (!norm) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Prakriti serves India only — select a valid Indian state or union territory' });
  return norm;
});
const DUMMY = bcrypt.hashSync('not-a-real-password', 10); // equalises timing for unknown emails
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role.toLowerCase(), city: u.city, phone: u.phone, status: u.status, emailVerified: u.email_verified, sellerId: u.seller_id || undefined, farmerId: u.farmer_id || undefined });
const load = async (id) => (await q('SELECT u.*,(SELECT id FROM seller_profiles WHERE user_id=u.id) seller_id,(SELECT id FROM farmer_profiles WHERE user_id=u.id) farmer_id FROM users u WHERE u.id=$1', [id])).rows[0];

r.post('/send-otp', ah(async (req, res) => {
  const b = parse(z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(120),
    role: z.enum(['CUSTOMER', 'SELLER', 'FARMER']).default('CUSTOMER'),
  }), req.body);
  const exists = (await q('SELECT 1 FROM users WHERE lower(email)=lower($1)', [b.email])).rowCount;
  if (exists) throw new HttpError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
  const recent = (await q(
    `SELECT count(*)::int AS cnt, max(created_at) AS last_at FROM email_otps WHERE lower(email)=lower($1) AND created_at > now() - interval '15 minutes'`,
    [b.email],
  )).rows[0];
  if (recent.last_at && (Date.now() - new Date(recent.last_at).getTime()) < 45 * 1000) {
    throw new HttpError(429, 'Please wait 45 seconds before requesting another verification code', 'OTP_COOLDOWN');
  }
  if (recent.cnt >= 5) {
    throw new HttpError(429, 'Too many verification codes requested — please try again in 15 minutes', 'RATE_LIMIT');
  }
  const otp = String(crypto.randomInt(100000, 1000000));
  const row = (await q(
    `INSERT INTO email_otps(email,otp_hash,expires_at) VALUES ($1,$2, now() + interval '10 minutes') RETURNING id`,
    [b.email.toLowerCase(), sha(otp)],
  )).rows[0];
  await q(`UPDATE email_otps SET used_at=now() WHERE lower(email)=lower($1) AND id<>$2 AND used_at IS NULL`, [b.email, row.id]);
  let sent;
  try {
    sent = await dispatchOtpEmail({ toEmail: b.email, toName: b.name, otp, role: b.role });
  } catch (e) {
    await q('DELETE FROM email_otps WHERE id=$1', [row.id]);
    throw e;
  }
  ok(res, {
    sent: true,
    delivery: sent.delivery,
    expiresInSec: 600,
    ...(process.env.NODE_ENV === 'test' ? { devOtp: otp } : {}),
  });
}));

r.post('/register', ah(async (req, res) => {
  const yr = new Date().getFullYear();
  const b = parse(z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(120),
    password: pwd,
    role: z.enum(['CUSTOMER', 'SELLER', 'FARMER']).default('CUSTOMER'),
    otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code sent to your email').optional(),
    city: z.string().trim().max(60).optional(),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number').optional().or(z.literal('')),
    state: OptIndiaState,
    village: z.string().trim().max(80).optional(),
    acres: z.coerce.number().int().min(1).max(50000).optional(),
    crops: z.string().trim().max(200).optional(),
    since: z.coerce.number().int().min(1950).max(yr).optional(),
    bio: z.string().trim().max(500).optional(),
    owner: z.string().trim().max(80).optional(),
  }), req.body);

  const needOtp = process.env.NODE_ENV !== 'test' || Boolean(b.otp);
  let otpRow = null;
  if (needOtp) {
    if (!b.otp) throw new HttpError(400, 'Please verify your email with the 6-digit OTP first', 'OTP_REQUIRED');
    otpRow = (await q(
      `SELECT id, otp_hash, attempts FROM email_otps WHERE lower(email)=lower($1) AND used_at IS NULL AND expires_at > now() ORDER BY created_at DESC LIMIT 1`,
      [b.email],
    )).rows[0];
    if (!otpRow) throw new HttpError(400, 'Verification code expired or not requested — please request a new code', 'OTP_EXPIRED');
    if (otpRow.attempts >= 5) throw new HttpError(429, 'Too many incorrect attempts — please request a new verification code', 'OTP_LOCKED');
    if (sha(b.otp) !== otpRow.otp_hash) {
      await q('UPDATE email_otps SET attempts=attempts+1 WHERE id=$1', [otpRow.id]);
      const left = 4 - otpRow.attempts;
      throw new HttpError(400, left > 0 ? `Incorrect verification code (${left} attempts remaining)` : 'Too many incorrect attempts — please request a new verification code', 'INVALID_OTP');
    }
  }

  const hash = await bcrypt.hash(b.password, 10);
  const status = b.role === 'CUSTOMER' ? 'active' : 'pending'; // sellers/farmers need admin approval; ADMIN can never be self-registered
  const userCity = b.city || b.village || null;
  const phone = b.phone || null;
  const emailVerified = Boolean(otpRow);
  const user = await tx(async (c) => {
    if (otpRow) {
      const consumed = (await c.query('UPDATE email_otps SET used_at=now() WHERE id=$1 AND used_at IS NULL RETURNING id', [otpRow.id])).rows[0];
      if (!consumed) throw new HttpError(400, 'Verification code was already used — please request a new code', 'OTP_EXPIRED');
    }
    const u = (await c.query('INSERT INTO users(name,email,password_hash,role,status,city,phone,email_verified) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id', [b.name, b.email, hash, b.role, status, userCity, phone, emailVerified])).rows[0];
    if (b.role === 'SELLER') {
      await c.query(
        'INSERT INTO seller_profiles(id,user_id,name,owner,city,state,since,hue,bio_en,bio_hi) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
        [rid('s-'), u.id, b.name, b.owner || b.name, b.city || null, b.state || null, b.since || yr, '#8DBE6E', b.bio || null, b.bio || null],
      );
    }
    if (b.role === 'FARMER') {
      const loc = [b.village, b.city].filter(Boolean).join(', ') || null;
      await c.query(
        'INSERT INTO farmer_profiles(id,user_id,name,village,state,acres,crops,since,hue,bio_en,bio_hi) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
        [rid('f-'), u.id, b.name, loc, b.state || null, b.acres ?? null, b.crops || null, b.since || yr, '#E0B050', b.bio || null, b.bio || null],
      );
    }
    return u;
  }).catch((e) => { if (e.code === '23505') throw new HttpError(409, 'An account with this email already exists', 'EMAIL_TAKEN'); throw e; });
  const tok = crypto.randomBytes(24).toString('hex');
  if (!emailVerified) await q('INSERT INTO email_verification_tokens(user_id,token_hash,expires_at) VALUES ($1,$2, now()+interval \'2 days\')', [user.id, sha(tok)]);
  const u = await load(user.id);
  ok(res, { token: signToken(u), user: pub(u), ...(!emailVerified && !config.prod ? { devVerifyToken: tok } : {}) }, 201);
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
  const yr = new Date().getFullYear();
  const b = parse(z.object({
    name: z.string().trim().min(2).max(80).optional(),
    city: z.string().trim().max(60).optional(),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number').optional().or(z.literal('')),
    owner: z.string().trim().min(2).max(80).optional(),
    village: z.string().trim().min(2).max(80).optional(),
    state: OptIndiaState,
    acres: z.coerce.number().int().min(1).max(50000).optional(),
    crops: z.string().trim().max(200).optional(),
    since: z.coerce.number().int().min(1950).max(yr).optional(),
    bio: z.string().trim().max(500).optional(),
  }).strict(), req.body); // `.strict()` rejects role/status/email etc.
  const phoneVal = b.phone === '' ? null : b.phone;
  const userCity = b.city !== undefined ? (b.city || null) : undefined;
  await tx(async (c) => {
    await c.query(
      'UPDATE users SET name=COALESCE($2,name), city=CASE WHEN $3::boolean THEN $4 ELSE city END, phone=CASE WHEN $5::boolean THEN $6 ELSE phone END WHERE id=$1',
      [req.user.id, b.name ?? null, userCity !== undefined, userCity ?? null, b.phone !== undefined, phoneVal ?? null],
    );
    if (req.user.role === 'SELLER' && req.user.seller_id) {
      await c.query(
        'UPDATE seller_profiles SET name=COALESCE($2,name), owner=COALESCE($3,owner), city=COALESCE($4,city), state=COALESCE($5,state), since=COALESCE($6,since), bio_en=CASE WHEN $7::boolean THEN $8 ELSE bio_en END, bio_hi=CASE WHEN $7::boolean THEN $8 ELSE bio_hi END WHERE id=$1',
        [req.user.seller_id, b.name ?? null, b.owner ?? null, b.city ?? null, b.state ?? null, b.since ?? null, b.bio !== undefined, b.bio || null],
      );
    }
    if (req.user.role === 'FARMER' && req.user.farmer_id) {
      await c.query(
        'UPDATE farmer_profiles SET name=COALESCE($2,name), village=COALESCE($3,village), state=COALESCE($4,state), acres=COALESCE($5,acres), crops=COALESCE($6,crops), since=COALESCE($7,since), bio_en=CASE WHEN $8::boolean THEN $9 ELSE bio_en END, bio_hi=CASE WHEN $8::boolean THEN $9 ELSE bio_hi END WHERE id=$1',
        [req.user.farmer_id, b.name ?? null, b.village ?? null, b.state ?? null, b.acres ?? null, b.crops ?? null, b.since ?? null, b.bio !== undefined, b.bio || null],
      );
    }
  });
  ok(res, { user: pub(await load(req.user.id)) });
}));

users.delete('/me', ah(async (req, res) => {
  if (req.user.role === 'ADMIN') throw new HttpError(403, 'Admin accounts cannot be deleted', 'FORBIDDEN');
  const b = parse(z.object({
    password: z.string().min(1, 'Password is required').max(72),
    confirm: z.literal('DELETE'),
  }), req.body);
  const row = (await q('SELECT password_hash FROM users WHERE id=$1', [req.user.id])).rows[0];
  if (!row || !(await bcrypt.compare(b.password, row.password_hash))) {
    throw new HttpError(401, 'Incorrect password', 'BAD_CREDENTIALS');
  }
  await tx(async (c) => {
    const uid = req.user.id;
    const activeOrders = (await c.query(
      `SELECT count(*)::int n FROM orders o
       WHERE o.user_id=$1 AND o.status='ACTIVE'
         AND EXISTS (SELECT 1 FROM order_items i WHERE i.order_id=o.id AND i.stage<6)`,
      [uid],
    )).rows[0].n;
    if (activeOrders > 0) {
      throw new HttpError(409, 'You cannot delete your account while you have an order currently in delivery. Please wait until all active orders are delivered.', 'ACTIVE_ORDERS');
    }
    if (req.user.role === 'SELLER' && req.user.seller_id) {
      const activeFulfill = (await c.query(
        `SELECT count(*)::int n FROM order_items i
         JOIN orders o ON o.id=i.order_id
         WHERE i.seller_id=$1 AND o.status='ACTIVE' AND i.stage<6`,
        [req.user.seller_id],
      )).rows[0].n;
      if (activeFulfill > 0) {
        throw new HttpError(409, 'You cannot delete your account while you have customer orders currently in delivery.', 'ACTIVE_ORDERS');
      }
    }
    if (req.user.role === 'FARMER' && req.user.farmer_id) {
      const activeFulfill = (await c.query(
        `SELECT count(*)::int n FROM order_items i
         JOIN orders o ON o.id=i.order_id
         WHERE i.farmer_id=$1 AND o.status='ACTIVE' AND i.stage<6`,
        [req.user.farmer_id],
      )).rows[0].n;
      if (activeFulfill > 0) {
        throw new HttpError(409, 'You cannot delete your account while you have direct farm orders currently in delivery.', 'ACTIVE_ORDERS');
      }
    }
    await c.query("UPDATE subscriptions SET status='cancelled' WHERE user_id=$1 AND status IN ('active','paused','pending')", [uid]);
    await c.query('DELETE FROM addresses WHERE user_id=$1', [uid]);
    await c.query('DELETE FROM carts WHERE user_id=$1', [uid]);
    await c.query('DELETE FROM password_reset_tokens WHERE user_id=$1', [uid]);
    await c.query('DELETE FROM email_verification_tokens WHERE user_id=$1', [uid]);
    await c.query('DELETE FROM user_rewards WHERE user_id=$1', [uid]);
    await c.query('DELETE FROM coupon_redemptions WHERE code IN (SELECT code FROM coupons WHERE owner_user_id=$1)', [uid]);
    await c.query('DELETE FROM coupons WHERE owner_user_id=$1', [uid]);

    if (req.user.role === 'SELLER' && req.user.seller_id) {
      const sid = req.user.seller_id;
      await c.query('UPDATE products SET active=FALSE WHERE seller_id=$1', [sid]);
      const refs = (await c.query('SELECT (SELECT count(*)::int FROM products WHERE seller_id=$1)+(SELECT count(*)::int FROM order_items WHERE seller_id=$1)+(SELECT count(*)::int FROM seller_settlements WHERE seller_id=$1) n', [sid])).rows[0].n;
      if (refs === 0) await c.query('DELETE FROM seller_profiles WHERE id=$1', [sid]);
      else await c.query('UPDATE seller_profiles SET user_id=NULL WHERE id=$1', [sid]);
    }
    if (req.user.role === 'FARMER' && req.user.farmer_id) {
      const fid = req.user.farmer_id;
      await c.query('UPDATE farmer_offers SET active=FALSE, stock=0 WHERE farmer_id=$1', [fid]);
      await c.query('DELETE FROM harvests WHERE farmer_id=$1', [fid]);
      await c.query('DELETE FROM buyer_requests WHERE farmer_id=$1', [fid]);
      const refs = (await c.query('SELECT (SELECT count(*)::int FROM farmer_offers WHERE farmer_id=$1)+(SELECT count(*)::int FROM order_items WHERE farmer_id=$1)+(SELECT count(*)::int FROM seller_settlements WHERE farmer_id=$1) n', [fid])).rows[0].n;
      if (refs === 0) await c.query('DELETE FROM farmer_profiles WHERE id=$1', [fid]);
      else await c.query('UPDATE farmer_profiles SET user_id=NULL WHERE id=$1', [fid]);
    }

    const hist = (await c.query(
      `SELECT (SELECT count(*)::int FROM orders WHERE user_id=$1)
        + (SELECT count(*)::int FROM payments WHERE user_id=$1)
        + (SELECT count(*)::int FROM club_memberships WHERE user_id=$1)
        + (SELECT count(*)::int FROM subscriptions WHERE user_id=$1)
        + (SELECT count(*)::int FROM food_clubs WHERE host_user_id=$1)
        + (SELECT count(*)::int FROM coupon_redemptions WHERE user_id=$1)
        + (SELECT count(*)::int FROM eco_contributions WHERE user_id=$1)
        + (SELECT count(*)::int FROM reward_transactions WHERE user_id=$1)
        + (SELECT count(*)::int FROM challenge_claims WHERE user_id=$1)
        + (SELECT count(*)::int FROM reviews WHERE user_id=$1)
        + (SELECT count(*)::int FROM order_status_history WHERE changed_by=$1)
        + (SELECT count(*)::int FROM refunds WHERE requested_by=$1)
        + (SELECT count(*)::int FROM admin_logs WHERE admin_id=$1) AS n`,
      [uid],
    )).rows[0].n;
    if (hist === 0) {
      await c.query('DELETE FROM users WHERE id=$1', [uid]);
    } else {
      await c.query(
        "UPDATE users SET email=$2, password_hash='DELETED', phone=NULL, status='suspended', deleted_at=now() WHERE id=$1",
        [uid, `deleted-${uid}@deleted.prakriti.local`],
      );
    }
  });
  ok(res, { deleted: true });
}));
users.get('/me/addresses', ah(async (req, res) => ok(res, (await q('SELECT id,name,phone,line,city,state,pin FROM addresses WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id])).rows)));
users.post('/me/addresses', ah(async (req, res) => {
  const b = parse(z.object({
    name: z.string().trim().min(2),
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    line: z.string().trim().min(6),
    city: z.string().trim().min(2),
    state: z.string().trim().min(2).transform((s, ctx) => {
      const n = normalizeIndiaState(s);
      if (!n) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Prakriti serves India only — select a valid Indian state or union territory' });
      return n;
    }),
    pin: z.string().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian PIN code'),
  }), req.body);
  const a = (await q('INSERT INTO addresses(user_id,name,phone,line,city,state,pin) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id', [req.user.id, b.name, b.phone, b.line, b.city, b.state, b.pin])).rows[0];
  ok(res, { id: a.id }, 201);
}));
users.delete('/me/addresses/:id', ah(async (req, res) => { await q('DELETE FROM addresses WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]); ok(res, { deleted: true }); }));
