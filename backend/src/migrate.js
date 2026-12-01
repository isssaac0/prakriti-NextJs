import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
export async function migrate() {
  await pool.query('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, at TIMESTAMPTZ NOT NULL DEFAULT now())');
  const done = new Set((await pool.query('SELECT name FROM _migrations')).rows.map((r) => r.name));
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    const c = await pool.connect();
    try { await c.query('BEGIN'); await c.query(fs.readFileSync(path.join(dir, f), 'utf8')); await c.query('INSERT INTO _migrations(name) VALUES ($1)', [f]); await c.query('COMMIT'); console.log('migrated', f); }
    catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) migrate().then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
