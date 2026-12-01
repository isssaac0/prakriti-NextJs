import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { config } from './config.js';
import { q } from './db.js';

export class HttpError extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }
export const bad = (m, code) => new HttpError(400, m, code);
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const ok = (res, data, status = 200) => res.status(status).json({ ok: true, data });
export const parse = (schema, data) => schema.parse(data);
export const money = (n) => Math.round(n * 100) / 100;
export const rid = (p, len = 6) => p + Math.random().toString(36).slice(2, 2 + len).toUpperCase();

export const signToken = (u) => jwt.sign({ sub: u.id, role: u.role }, config.jwtSecret, { expiresIn: config.jwtExpires });

/** Authenticates the bearer token and loads the CURRENT user row (role/status always come from the DB, never from the token). */
export const auth = (required = true) => ah(async (req, _res, next) => {
  const h = req.headers.authorization || '';
  const tok = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!tok) { if (required) throw new HttpError(401, 'Sign in required', 'AUTH_REQUIRED'); return next(); }
  let p; try { p = jwt.verify(tok, config.jwtSecret); } catch { throw new HttpError(401, 'Session expired — please sign in again', 'TOKEN_INVALID'); }
  const { rows } = await q(`SELECT u.id,u.name,u.email,u.role,u.status,u.city,u.phone,u.email_verified,
      (SELECT id FROM seller_profiles WHERE user_id=u.id) AS seller_id,(SELECT id FROM farmer_profiles WHERE user_id=u.id) AS farmer_id FROM users u WHERE u.id=$1`, [p.sub]);
  const u = rows[0];
  if (!u) throw new HttpError(401, 'Account not found', 'TOKEN_INVALID');
  if (u.status === 'suspended') throw new HttpError(403, 'This account is suspended', 'SUSPENDED');
  req.user = u; next();
});
export const role = (...roles) => (req, _res, next) => (roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'You do not have access to this resource', 'FORBIDDEN')));
/** Sellers/farmers must be approved (status active) before they can change catalogue data. */
export const approved = (req, _res, next) => (req.user.status === 'active' ? next() : next(new HttpError(403, 'Your account is awaiting admin approval', 'PENDING_APPROVAL')));

export function errorHandler(err, req, res, _next) { // eslint-disable-line
  if (err instanceof ZodError) return res.status(400).json({ ok: false, error: { message: err.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; '), code: 'VALIDATION' } });
  if (err instanceof HttpError) return res.status(err.status).json({ ok: false, error: { message: err.message, code: err.code } });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ ok: false, error: { message: 'Malformed JSON body', code: 'BAD_JSON' } });
  if (err.code === '22P02') return res.status(400).json({ ok: false, error: { message: 'Invalid identifier', code: 'VALIDATION' } });
  if (err.code === '23505') return res.status(409).json({ ok: false, error: { message: 'That already exists', code: 'DUPLICATE' } });
  if (err.code === '23514' || err.code === '23503') return res.status(409).json({ ok: false, error: { message: 'That change conflicts with current data', code: 'CONFLICT' } });
  if (!config.prod || process.env.NODE_ENV !== 'test') console.error(`[${req.method} ${req.path}]`, err); // internals are logged, never returned
  res.status(500).json({ ok: false, error: { message: 'Something went wrong. Please try again.', code: 'INTERNAL' } });
}

export async function audit(c, adminId, action, target, meta) {
  await (c || { query: q }).query('INSERT INTO admin_logs(admin_id,action,target,meta) VALUES ($1,$2,$3,$4)', [adminId, action, target, meta ? JSON.stringify(meta) : null]);
}
