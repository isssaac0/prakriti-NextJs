import { describe, it, expect } from 'vitest';
import { http, login, as, newCustomer } from './helpers.js';
describe('auth', () => {
  it('registers, hashes password, and returns a token', async () => {
    const c = await newCustomer(); expect(c.token).toBeTruthy(); expect(c.user.role).toBe('customer');
    const { pool } = await import('../src/db.js'); const r = await pool.query('SELECT password_hash FROM users WHERE email=$1', [c.email]); expect(r.rows[0].password_hash).toMatch(/^\$2[aby]\$/);
  });
  it('rejects duplicate registration', async () => {
    const c = await newCustomer(); const r = await http().post('/api/auth/register').send({ name: 'Dup', email: c.email.toUpperCase(), password: 'Passw0rd1' }); expect(r.status).toBe(409);
  });
  it('rejects weak password / bad body', async () => {
    expect((await http().post('/api/auth/register').send({ name: 'A', email: 'x', password: '1' })).status).toBe(400);
  });
  it('cannot self-register as ADMIN; seller signup is pending', async () => {
    const a = await http().post('/api/auth/register').send({ name: 'Evil Admin', email: `e${Date.now()}@t.in`, password: 'Passw0rd1', role: 'ADMIN' }); expect(a.status).toBe(400);
    const s = await http().post('/api/auth/register').send({ name: 'New Seller', email: `s${Date.now()}@t.in`, password: 'Passw0rd1', role: 'SELLER' }); expect(s.body.data.user.status).toBe('pending');
    const p = await as(s.body.data.token).post('/api/products', { en: 'Test Product', cat: 'veg', price: 10, unit: 'kg', stock: 5 }); expect(p.status).toBe(403);
  });
  it('logs in, rejects wrong password and wrong role', async () => {
    const c = await newCustomer();
    expect((await http().post('/api/auth/login').send({ email: c.email, password: 'Passw0rd1' })).status).toBe(200);
    expect((await http().post('/api/auth/login').send({ email: c.email, password: 'WrongPass1' })).status).toBe(401);
    expect((await http().post('/api/auth/login').send({ email: c.email, password: 'Passw0rd1', role: 'ADMIN' })).status).toBe(401);
  });
  it('protects routes and enforces roles', async () => {
    expect((await http().get('/api/orders')).status).toBe(401);
    expect((await http().get('/api/orders').set('Authorization', 'Bearer junk')).status).toBe(401);
    const c = await newCustomer(); expect((await c.api.get('/api/admin/users')).status).toBe(403);
    const a = await login('ADMIN'); expect((await as(a.token).get('/api/admin/users')).status).toBe(200);
  });
  it('ignores a role smuggled into profile updates', async () => {
    const c = await newCustomer(); expect((await c.api.patch('/api/users/me', { role: 'ADMIN' })).status).toBe(400);
    expect((await c.api.get('/api/auth/me')).body.data.user.role).toBe('customer');
  });
  it('password reset flow works once', async () => {
    const c = await newCustomer(); const f = await http().post('/api/auth/forgot-password').send({ email: c.email }); const t = f.body.data.devToken;
    expect((await http().post('/api/auth/reset-password').send({ token: t, password: 'NewPass123' })).status).toBe(200);
    expect((await http().post('/api/auth/reset-password').send({ token: t, password: 'Another123' })).status).toBe(400);
    expect((await http().post('/api/auth/login').send({ email: c.email, password: 'NewPass123' })).status).toBe(200);
  });
  it('suspended users are locked out', async () => {
    const c = await newCustomer(); const a = as((await login('ADMIN')).token);
    await a.patch(`/api/admin/users/${c.user.id}/status`, { status: 'suspended' }); expect((await c.api.get('/api/auth/me')).status).toBe(403);
  });
});
