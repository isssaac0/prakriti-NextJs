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

export const INDIA_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];
const STATE_ALIASES = {
  'nct of delhi': 'Delhi',
  'new delhi': 'Delhi',
  'jammu & kashmir': 'Jammu and Kashmir',
  'andaman & nicobar islands': 'Andaman and Nicobar Islands',
  'dadra & nagar haveli and daman & diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'pondicherry': 'Puducherry',
  'orissa': 'Odisha',
  'uttaranchal': 'Uttarakhand',
};
const STATE_MAP = new Map([...INDIA_STATES.map((s) => [s.toLowerCase(), s]), ...Object.entries(STATE_ALIASES)]);
export const normalizeIndiaState = (raw) => STATE_MAP.get(String(raw || '').trim().toLowerCase()) || null;

export const FARM_CATS = ['veg', 'fruit', 'dairy', 'grain', 'pulse', 'spice', 'pantry'];
export const FARM_UNITS = ['kg', '500 g', '250 g', '100 g', 'litre', 'dozen', 'pc', 'bunch', 'quintal'];
export const FARM_PRODUCE_BY_CAT = {
  veg: ['tomato', 'tomatoes', 'potato', 'potatoes', 'aloo', 'onion', 'onions', 'pyaz', 'spinach', 'palak', 'carrot', 'carrots', 'gajar', 'brinjal', 'baingan', 'eggplant', 'cauliflower', 'gobhi', 'cabbage', 'patta gobhi', 'peas', 'matar', 'chilli', 'chillies', 'mirch', 'ginger', 'adrak', 'garlic', 'lahsun', 'okra', 'bhindi', 'ladyfinger', 'bottle gourd', 'lauki', 'bitter gourd', 'karela', 'ridge gourd', 'turai', 'pumpkin', 'kaddu', 'radish', 'mooli', 'beetroot', 'chukandar', 'turnip', 'shalgam', 'sweet potato', 'shakarkand', 'cucumber', 'kheera', 'capsicum', 'shimla mirch', 'beans', 'french beans', 'cluster beans', 'gawar', 'fenugreek', 'methi', 'coriander', 'dhania', 'mint', 'pudina', 'curry leaf', 'curry leaves', 'drumstick', 'moringa', 'sahjan', 'taro', 'arbi', 'yam', 'jimikand', 'mushroom', 'broccoli', 'lettuce', 'corn', 'sweet corn', 'makka', 'ash gourd', 'petha', 'pointed gourd', 'parwal', 'ivy gourd', 'tindora', 'tinda', 'squash'],
  fruit: ['mango', 'mangoes', 'aam', 'alphonso', 'kesar', 'dasheri', 'langra', 'apple', 'apples', 'seb', 'kinnaur', 'banana', 'bananas', 'kela', 'nendran', 'orange', 'oranges', 'santara', 'kinnow', 'grape', 'grapes', 'angoor', 'lemon', 'lemons', 'nimbu', 'lime', 'guava', 'amrood', 'papaya', 'papita', 'pomegranate', 'anar', 'watermelon', 'tarbooz', 'muskmelon', 'kharbooja', 'pineapple', 'ananas', 'jackfruit', 'kathal', 'litchi', 'lychee', 'jamun', 'amla', 'gooseberry', 'chikoo', 'sapota', 'custard apple', 'sitaphal', 'fig', 'anjeer', 'plum', 'peach', 'apricot', 'pear', 'nashpati', 'strawberry', 'berries', 'coconut', 'nariyal', 'dates', 'khajoor', 'ber', 'mosambi', 'sweet lime', 'wood apple', 'bael'],
  dairy: ['milk', 'doodh', 'a2 milk', 'cow milk', 'buffalo milk', 'curd', 'dahi', 'paneer', 'ghee', 'bilona ghee', 'butter', 'makkhan', 'buttermilk', 'chaas', 'lassi', 'cheese', 'khoya', 'mawa', 'egg', 'eggs', 'anda', 'desi eggs'],
  grain: ['wheat', 'gehu', 'gehun', 'atta', 'sharbati', 'khapli', 'emmer', 'rice', 'chawal', 'basmati', 'paddy', 'dhan', 'ragi', 'nachni', 'finger millet', 'bajra', 'pearl millet', 'jowar', 'sorghum', 'foxtail millet', 'kangni', 'kodo', 'barnyard millet', 'sanwa', 'little millet', 'kutki', 'millet', 'millets', 'poha', 'flattened rice', 'dalia', 'broken wheat', 'suji', 'semolina', 'maize', 'makka', 'barley', 'jau', 'oats', 'quinoa', 'amaranth', 'rajgira', 'buckwheat', 'kuttu', 'sattu', 'besan'],
  pulse: ['dal', 'toor', 'arhar', 'moong', 'mung', 'urad', 'masoor', 'chana', 'gram', 'chickpea', 'kabuli chana', 'kala chana', 'rajma', 'kidney bean', 'kidney beans', 'lobia', 'black eyed pea', 'moth', 'kulthi', 'horse gram', 'soybean', 'soya', 'lentil', 'lentils', 'pulses', 'peas', 'matar'],
  spice: ['turmeric', 'haldi', 'lakadong', 'cardamom', 'elaichi', 'pepper', 'black pepper', 'kali mirch', 'cumin', 'jeera', 'coriander', 'dhania', 'mustard', 'sarson', 'rai', 'chilli', 'red chilli', 'lal mirch', 'clove', 'laung', 'cinnamon', 'dalchini', 'nutmeg', 'jaiphal', 'mace', 'javitri', 'fennel', 'saunf', 'fenugreek', 'methi', 'carom', 'ajwain', 'nigella', 'kalonji', 'asafoetida', 'hing', 'bay leaf', 'tej patta', 'star anise', 'saffron', 'kesar', 'tamarind', 'imli', 'kokum', 'amchur', 'cocoa', 'vanilla', 'curry powder', 'garam masala', 'spice'],
  pantry: ['honey', 'shahad', 'jaggery', 'gud', 'gur', 'cane sugar', 'khand', 'mustard oil', 'sarson oil', 'groundnut oil', 'peanut oil', 'sesame oil', 'til oil', 'coconut oil', 'ghee', 'pickle', 'achaar', 'papad', 'tea', 'chai', 'coffee', 'moringa powder', 'triphala', 'amla juice', 'aloe vera', 'vinegar', 'sirka', 'sesame', 'til', 'flax', 'alsi', 'chia', 'groundnut', 'peanut', 'cashew', 'kaju', 'almond', 'badam', 'walnut', 'akhrot', 'raisin', 'kishmish', 'makhana', 'fox nut'],
};
const BLOCKED_PRODUCE_RE = /\b(iphone|samsung|phone|mobile|laptop|computer|tablet|tv|camera|watch|headphone|earphone|charger|cable|shoe|shoes|sneaker|shirt|jeans|dress|jacket|cosmetic|perfume|plastic|chemical|pesticide|urea|dap|fertilizer|liquor|alcohol|beer|wine|whisky|vodka|tobacco|cigarette|bidi|vape|gun|weapon|knife|gold|silver|crypto|bitcoin|pizza|burger|noodle|maggi|soda|cola|medicine|drug|cement|brick|sand|petrol|diesel)\b/i;
const ALL_FARM_TERMS = Object.values(FARM_PRODUCE_BY_CAT).flat();
export function isAllowedFarmProduce(name, cat = null) {
  const s = String(name || '').trim().toLowerCase();
  if (s.length < 2 || BLOCKED_PRODUCE_RE.test(s)) return false;
  const list = cat ? (FARM_PRODUCE_BY_CAT[cat] || []) : ALL_FARM_TERMS;
  return list.some((kw) => s === kw || s.includes(kw));
}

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
  if (err?.statusCode && err?.error?.description) return res.status(err.statusCode >= 400 && err.statusCode < 500 ? 400 : 502).json({ ok: false, error: { message: err.error.description, code: err.error.code || 'GATEWAY_ERROR' } });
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
