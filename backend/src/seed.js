import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool, tx } from './db.js';
import { config } from './config.js';
import { migrate } from './migrate.js';
import { CHALLENGES } from './services/rewards.js';

const data = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'seed', 'seed-data.json'), 'utf8'));
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Demo@1234';

/** Marketplace content (categories, sellers, farmers, products, offers, coupons, clubs, challenges). Safe for production. */
export async function seedCatalog(c) {
  for (const x of data.cats) await c.query('INSERT INTO categories(id,en,hi,emoji) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING', [x.id, x.en, x.hi, x.emoji]);
  for (const s of data.sellers) await c.query('INSERT INTO seller_profiles(id,name,owner,city,state,since,hue,bio_en,bio_hi) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING', [s.id, s.name, s.owner, s.city, s.state, s.since, s.hue, s.bio.en, s.bio.hi]);
  for (const f of data.farmers) await c.query('INSERT INTO farmer_profiles(id,name,village,state,acres,crops,since,hue,bio_en,bio_hi) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING', [f.id, f.name, f.village, f.state, f.acres, f.crops, f.since, f.hue, f.bio.en, f.bio.hi]);
  for (const p of data.products) await c.query('INSERT INTO products(id,en,hi,category_id,price,unit,emoji,seller_id,origin,tags,stock,badge,featured,rating) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (id) DO NOTHING', [p.id, p.en, p.hi, p.cat, p.price, p.unit, p.emoji, p.seller, p.origin, p.tags, p.stock, p.badge || null, !!p.featured, p.rating]);
  for (const [pid, o] of Object.entries(data.offers)) await c.query('INSERT INTO farmer_offers(product_id,farmer_id,price,moq,days,stock,active) VALUES ($1,$2,$3,$4,$5,$6,TRUE) ON CONFLICT DO NOTHING', [pid, o.fid, o.price, o.moq, o.days, o.moq * 20]);
  for (const x of data.coupons) await c.query('INSERT INTO coupons(code,type,value,max_discount,min_purchase,active,uses,label_en,label_hi,per_user_limit) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,1) ON CONFLICT (code) DO NOTHING', [x.code, x.type, x.value, x.max || 0, x.min || 0, x.active, x.uses, x.label.en, x.label.hi]);
  await c.query('UPDATE coupons SET per_user_limit=0 WHERE code=\'FREESHIP\''); // free-delivery code is reusable
  for (const ch of CHALLENGES) await c.query('INSERT INTO challenges(id,title_en,points) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [ch.id, ch.en, ch.points]);
  for (const k of data.clubs) await c.query('INSERT INTO food_clubs(id,product_id,title_en,title_hi,area,host_name,target,price,members,closes_at,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, now() + ($10 || \' days\')::interval, $11) ON CONFLICT (id) DO NOTHING', [k.id, k.pid, k.title.en, k.title.hi, k.area, k.host, k.target, k.price, k.members, String(k.days), k.members >= k.target ? 'FILLED' : 'OPEN']);
}

/** Development-only demo accounts, reviews, harvests and buyer requests. Refuses to run in production. */
export async function seedDemo(c) {
  if (config.prod) throw new Error('Refusing to seed demo accounts in production');
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const map = { 'u-demo': 'aarav@example.in' };
  for (const u of data.users) {
    const role = u.role.toUpperCase(); const status = u.status;
    const r = await c.query('INSERT INTO users(name,email,password_hash,role,status,city,email_verified) VALUES ($1,$2,$3,$4,$5,$6,TRUE) ON CONFLICT (lower(email)) DO UPDATE SET name=EXCLUDED.name RETURNING id', [u.name, u.email, hash, role, status, u.city]);
    map[u.id] = r.rows[0].id;
  }
  const admin = await c.query('INSERT INTO users(name,email,password_hash,role,status,city,email_verified) VALUES (\'Prakriti Admin\',\'admin@prakriti.in\',$1,\'ADMIN\',\'active\',\'Chandigarh\',TRUE) ON CONFLICT (lower(email)) DO NOTHING RETURNING id', [hash]);
  void admin;
  // link demo seller/farmer users to profiles
  const link = { 'kheti@example.in': ['seller_profiles', 's1'], 'himalayan@example.in': ['seller_profiles', 's2'], 'coorg@example.in': ['seller_profiles', 's6'], 'gurmeet@example.in': ['farmer_profiles', 'f1'], 'lakshmi@example.in': ['farmer_profiles', 'f2'], 'pema@example.in': ['farmer_profiles', 'f4'] };
  for (const [email, [tbl, pid]] of Object.entries(link)) await c.query(`UPDATE ${tbl} SET user_id=(SELECT id FROM users WHERE email=$1) WHERE id=$2 AND user_id IS NULL`, [email, pid]);
  for (const h of data.harvests) await c.query('INSERT INTO harvests(id,farmer_id,crop,qty,price,loc,status) VALUES ($1,\'f1\',$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING', [h.id, h.crop, h.qty, h.price, h.loc, h.status]);
  for (const b of data.requests) await c.query('INSERT INTO buyer_requests(id,farmer_id,buyer,city,crop,qty,offer,status) VALUES ($1,\'f1\',$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING', [b.id, b.buyer, b.city, b.crop, b.qty, b.offer, b.status]);
  const have = (await c.query('SELECT count(*)::int n FROM reviews')).rows[0].n;
  if (!have) for (const r of data.reviews) await c.query('INSERT INTO reviews(user_id,target_id,target_type,rating,text,author,city,verified,created_at) VALUES (NULL,$1,$2,$3,$4,$5,$6,TRUE,$7)', [r.sellerId, r.sellerId[0] === 'f' ? 'farmer' : 'seller', r.rating, r.text, r.user, r.city, r.date]);
  await c.query('INSERT INTO user_rewards(user_id,points) VALUES ($1,120) ON CONFLICT DO NOTHING', [map['u-demo']]);
}

export async function seedAll({ demo = config.demo } = {}) { await migrate(); await tx(async (c) => { await seedCatalog(c); if (demo) await seedDemo(c); }); }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const demo = config.demo && !process.argv.includes('--no-demo');
  seedAll({ demo }).then(() => { console.log(`seeded catalog${demo ? ' + DEMO accounts (password: ' + DEMO_PASSWORD + ')' : ''}`); return pool.end(); }).catch((e) => { console.error(e); process.exit(1); });
}
