import pg from 'pg';
import { config } from './config.js';
pg.types.setTypeParser(1700, (v) => parseFloat(v)); // NUMERIC -> number (2 dp amounts)
pg.types.setTypeParser(20, (v) => parseInt(v, 10));
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 4,
  connectionTimeoutMillis: 20_000,
  idleTimeoutMillis: 30_000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 5_000,
});
pool.on('error', (err) => {
  if (process.env.NODE_ENV !== 'test') console.error('[pg pool]', err.code || err.message);
});
const TRANSIENT_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'EPIPE', '57P01', '57P02', '57P03']);
const isTransient = (err) => TRANSIENT_CODES.has(err?.code) || /Connection terminated unexpectedly/i.test(err?.message || '');
export const q = async (text, params) => {
  try { return await pool.query(text, params); }
  catch (e) { if (isTransient(e)) return pool.query(text, params); throw e; }
};
/** Run fn inside a transaction; rolls back on any throw. */
export async function tx(fn) {
  let c;
  try { c = await pool.connect(); }
  catch (e) { if (isTransient(e)) c = await pool.connect(); else throw e; }
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { try { await c.query('ROLLBACK'); } catch { /* ignore */ } throw e; }
  finally { c.release(); }
}
