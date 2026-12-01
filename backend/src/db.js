import pg from 'pg';
import { config } from './config.js';
pg.types.setTypeParser(1700, (v) => parseFloat(v)); // NUMERIC -> number (2 dp amounts)
pg.types.setTypeParser(20, (v) => parseInt(v, 10));
export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 20 });
export const q = (text, params) => pool.query(text, params);
/** Run fn inside a transaction; rolls back on any throw. */
export async function tx(fn) {
  const c = await pool.connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { try { await c.query('ROLLBACK'); } catch { /* ignore */ } throw e; }
  finally { c.release(); }
}
