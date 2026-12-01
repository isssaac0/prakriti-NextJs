import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { errorHandler, ok } from './lib.js';
import { q } from './db.js';
import * as auth from './routes/auth.js';
import * as cat from './routes/catalog.js';
import * as com from './routes/commerce.js';
import * as eng from './routes/engage.js';
import { admin } from './routes/admin.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, credentials: false }));
  const limiter = (max, windowMs = 15 * 60 * 1000) => (process.env.NODE_ENV === 'test' ? (_q, _r, n) => n() : rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { ok: false, error: { message: 'Too many requests — slow down.', code: 'RATE_LIMIT' } } }));
  app.use('/api', limiter(600));
  app.use('/api/auth', limiter(30));
  app.use('/api/payments', com.payments); // mounted before the global JSON parser: the webhook needs the raw body
  app.use(express.json({ limit: '100kb' }));
  app.get('/api/health', async (_req, res) => { await q('SELECT 1'); ok(res, { status: 'up' }); });
  app.use('/api/auth', auth.r); app.use('/api/users', auth.users);
  app.use('/api', cat.r); app.use('/api/farmers', cat.farmers); // public listing first, then the role-gated farmer router
  app.use('/api/cart', com.cart); app.use('/api/coupons', com.coupons); app.use('/api/orders', com.ordersR); app.use('/api/refunds', com.refunds);
  app.use('/api/clubs', eng.clubs); app.use('/api/subscriptions', eng.subs); app.use('/api/rewards', eng.rewards); app.use('/api/reviews', eng.reviews); app.use('/api/eco', eng.eco);
  app.use('/api/admin', admin);
  app.use('/api', (_req, res) => res.status(404).json({ ok: false, error: { message: 'Not found', code: 'NOT_FOUND' } }));
  app.use(errorHandler);
  return app;
}
