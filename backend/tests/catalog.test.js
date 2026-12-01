import { describe, it, expect } from 'vitest';
import { http, login, as } from './helpers.js';
describe('products & inventory', () => {
  it('lists, filters and shows details', async () => {
    const all = await http().get('/api/products'); expect(all.body.data.length).toBeGreaterThanOrEqual(39);
    expect((await http().get('/api/products?cat=dairy')).body.data.every((p) => p.cat === 'dairy')).toBe(true);
    expect((await http().get('/api/products?q=ghee')).body.data.some((p) => p.id === 'ghee')).toBe(true);
    const d = await http().get('/api/products/atta'); expect(d.body.data.offer.moq).toBe(25);
    expect((await http().get('/api/products/nope')).status).toBe(404);
  });
  it('seller creates & updates own product; cannot touch another seller\'s', async () => {
    const s = as((await login('SELLER')).token);
    const c = await s.post('/api/products', { en: 'Test Jaggery', cat: 'pantry', price: 80, unit: 'kg', stock: 10 }); expect(c.status).toBe(201);
    expect((await s.patch(`/api/products/${c.body.data.id}`, { stock: 25 })).body.data.stock).toBe(25);
    expect((await s.patch('/api/products/ghee', { price: 1 })).status).toBe(403); // ghee belongs to s5
    expect((await s.patch(`/api/products/${c.body.data.id}`, { featured: true })).status).toBe(403);
    expect((await s.del(`/api/products/${c.body.data.id}`)).status).toBe(200);
  });
  it('customer cannot create products; admin can feature', async () => {
    const cu = as((await login('CUSTOMER')).token); expect((await cu.post('/api/products', { en: 'Nope', cat: 'veg', price: 1, unit: 'kg' })).status).toBe(403);
    const a = as((await login('ADMIN')).token); expect((await a.patch('/api/products/tomato', { featured: true })).body.data.featured).toBe(true);
  });
  it('rejects invalid input', async () => {
    const s = as((await login('SELLER')).token); expect((await s.post('/api/products', { en: 'x', cat: 'veg', price: -5, unit: 'kg' })).status).toBe(400);
    expect((await s.patch('/api/products/tomato', { stock: -1 })).status).toBe(400);
  });
  it('farmer manages only own offers', async () => {
    const f = as((await login('FARMER')).token);
    expect((await f.put('/api/farmers/me/offers/atta', { price: 50, moq: 20 })).body.data.price).toBe(50);
    expect((await f.put('/api/farmers/me/offers/pepper', { price: 1 })).status).toBe(403); // pepper offer is f2's
    const cu = as((await login('CUSTOMER')).token); expect((await cu.get('/api/farmers/me/harvests')).status).toBe(403);
    expect((await f.post('/api/farmers/me/harvests', { crop: 'Mustard', qty: 500, price: 55 })).status).toBe(201);
  });
});
