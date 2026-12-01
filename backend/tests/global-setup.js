import pg from 'pg';
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL || 'postgres://prk:prk@localhost:5432/prakriti_test';
  process.env.DATABASE_URL = url; process.env.NODE_ENV = 'test';
  const c = new pg.Client({ connectionString: url }); await c.connect();
  await c.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;'); await c.end(); // fresh database every run
  const { seedAll } = await import('../src/seed.js'); const { pool } = await import('../src/db.js');
  await seedAll({ demo: true }); await pool.end();
}
