import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STAGE_MS } from './data/catalog';
import { get as GET, post, patch, put, del, setToken, setAuthExpiredHandler } from './api';
import { collectPayment } from './payments';

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
export const rid = (p = '') => p + Math.random().toString(36).slice(2, 8).toUpperCase();

export const getStage = (o, now = Date.now()) =>
  o.live ? Math.min(6, Math.floor((now - o.createdAt) / STAGE_MS) + (o.boost || 0)) : o.stage;

export const lineKey = (pid, clubId, mode) => pid + (clubId ? '@' + clubId : '') + (mode === 'farmer' ? '#f' : '');

// units of a product already in the cart on retailer lines (farmer-direct lines ship from the farm, not from shelf stock)
export const shelfQty = (cart, pid, exceptKey) => cart.reduce((n, l) => (l.pid === pid && l.mode !== 'farmer' && l.key !== exceptKey ? n + l.qty : n), 0);

export function calcTotals(cart, coupon) {
  const subtotal = cart.reduce((s, l) => s + l.price * l.qty, 0);
  let shipping = subtotal === 0 || subtotal >= 499 ? 0 : 49;
  let discount = 0;
  let error = null;
  if (coupon) {
    if (!coupon.active) error = 'This coupon is no longer active';
    else if (subtotal < coupon.min) error = `Add items worth ₹${coupon.min - subtotal} more to use ${coupon.code}`;
    else if (coupon.type === 'percent') discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.max || 1e9);
    else if (coupon.type === 'flat') discount = Math.min(coupon.value, subtotal);
    else if (coupon.type === 'ship') shipping = 0;
  }
  return { subtotal, discount, shipping, total: Math.max(0, subtotal - discount + shipping), error };
}

export const isLive = (m) => m.status === 'active' || m.status === 'confirmed';
export const EMPTY_VAULT = { balance: 0, history: [] };
export const vaultOf = (s) => (s.user && s.vault[s.user.id]) || EMPTY_VAULT;
const errMsg = (e) => (e && e.message) || 'Something went wrong';

let syncTimer = null;
export const useStore = create(
  persist(
    (set, get) => {
      // run an API call; on failure show the server's message (never swallow silently)
      const guard = async (fn, quiet = false) => { try { return await fn(); } catch (e) { if (!quiet) get().notify(errMsg(e), 'err'); return { ok: false, error: errMsg(e), code: e.code }; } };
      const syncCart = () => {
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => { const s = get(); if (!s.user || s.user.role !== 'customer') return; put('/cart', { lines: s.cart.map((l) => ({ key: l.key, pid: l.pid, qty: l.qty, mode: l.mode || 'retail', fid: l.fid, clubId: l.clubId })), couponCode: s.couponCode }).catch(() => {}); }, 600);
      };
      return {
        lang: 'en', token: null, user: null, hydrated: false, ready: false, config: { demo: false, razorpay: false },
        cart: [], couponCode: null, coupons: [], offers: {}, myCoupons: [], orders: [], subs: [], clubs: [], memberships: [], vault: {},
        reviews: [], points: 0, spins: 0, quizDone: false, claimed: [], products: [], users: [], harvests: [], requests: [], ecoSaved: 0,
        toast: null, cartOpen: false,

        setLang: (lang) => set({ lang }),
        notify: (msg, kind = 'ok') => { set({ toast: { msg, kind, id: Math.random() } }); },
        setCartOpen: (cartOpen) => set({ cartOpen }),

        // ---------- loading ----------
        bootstrap: async () => {
          setToken(get().token);
          const d = await guard(() => GET('/bootstrap'), true);
          if (d.ok === false) { set({ ready: true }); get().notify(d.error, 'err'); return; }
          set({ products: d.products, offers: d.offers, clubs: d.clubs, reviews: d.reviews, coupons: d.coupons, config: d.config, ready: true });
          if (get().token) await get().refreshUser();
        },
        // reload everything that belongs to the signed-in user (role-scoped on the server)
        refreshUser: async () => {
          const u = get().user; if (!u) return;
          const role = u.role; const next = {};
          try {
            const extra = role === 'customer' ? Promise.all([GET('/rewards/me'), GET('/clubs/me/memberships'), GET('/subscriptions'), GET('/coupons'), GET('/eco/me')])
              : role === 'farmer' ? Promise.all([GET('/farmers/me/harvests'), GET('/farmers/me/requests'), GET('/farmers/me/offers')])
              : role === 'admin' ? Promise.all([GET('/admin/users'), GET('/admin/coupons')]) : null;
            const [me, orders, ex] = await Promise.all([GET('/auth/me'), GET('/orders'), extra]); // one round trip instead of three in a row
            next.user = { ...u, ...me.user }; next.orders = orders;
            if (role === 'customer') { const [rw, cl, subs, cp, eco] = ex; Object.assign(next, { points: rw.points, spins: rw.spins, quizDone: rw.quizDone, claimed: rw.claimed, myCoupons: rw.myCoupons, memberships: cl.memberships, vault: { [u.id]: cl.vault }, subs, coupons: cp.coupons, ecoSaved: eco.plasticSavedKg }); }
            if (role === 'farmer') { const [h, r, o] = ex; Object.assign(next, { harvests: h, requests: r }); next.offers = { ...get().offers, ...o }; }
            if (role === 'admin') { const [us, cp] = ex; Object.assign(next, { users: us, coupons: cp }); }
            set(next);
          } catch (e) { if (e.status === 401) get().logout(); }
        },
        refreshCatalog: async () => { const d = await guard(() => GET('/bootstrap'), true); if (d.ok !== false) set({ products: d.products, offers: { ...d.offers, ...(get().user?.role === 'farmer' ? get().offers : {}) }, clubs: d.clubs, reviews: d.reviews }); },
        refreshOrders: async () => { if (get().user) { const o = await guard(() => GET('/orders'), true); if (Array.isArray(o)) set({ orders: o }); } },

        // ---------- auth ----------
        _session: async (d) => {
          const user = d.user; setToken(d.token);
          set({ token: d.token, user, cart: get().cart });
          // a customer's saved server-side basket restores if this browser's basket is empty
          if (user.role === 'customer' && !get().cart.length) {
            const sc = await guard(() => GET('/cart'), true);
            if (sc.lines) { const s = get(); const cart = sc.lines.map((l) => { const p = s.products.find((x) => x.id === l.pid); const o = s.offers[l.pid]; const club = s.clubs.find((c) => c.id === l.clubId); if (!p) return null; return { key: l.key, pid: l.pid, qty: l.qty, mode: l.mode, fid: l.fid, clubId: l.clubId, moq: l.mode === 'farmer' ? o?.moq : undefined, price: l.mode === 'farmer' ? o?.price ?? p.price : club ? club.price : p.price }; }).filter(Boolean); set({ cart, couponCode: sc.couponCode }); }
          }
          await get().refreshUser(); await get().refreshCatalog();
          return { ok: true, user };
        },
        login: async ({ email, password, role }) => guard(async () => get()._session(await post('/auth/login', { email, password, role: role?.toUpperCase() }))),
        // registering never signs the person in — they sign in afterwards
        register: async ({ name, email, password, role, city }) => guard(async () => { const d = await post('/auth/register', { name, email, password, role: role?.toUpperCase(), city }); return { ok: true, user: d.user }; }),
        demoLogin: async (role) => guard(async () => get()._session(await post('/auth/demo-login', { role: role.toUpperCase() }))),
        logout: () => { setToken(null); set({ token: null, user: null, cart: [], couponCode: null, cartOpen: false, orders: [], subs: [], memberships: [], vault: {}, points: 0, spins: 0, quizDone: false, claimed: [], myCoupons: [], users: [], harvests: [], requests: [], ecoSaved: 0 }); get().refreshCatalog(); },

        // ---------- cart (basket UI state is local; the server re-prices everything at checkout) ----------
        addToCart: (pid, qty = 1, extra = {}) => {
          const p = get().products.find((x) => x.id === pid);
          if (!p) return { ok: false, msg: 'Product not found' };
          const key = lineKey(pid, extra.clubId, extra.mode);
          const price = extra.price ?? p.price;
          const cart = [...get().cart];
          const i = cart.findIndex((l) => l.key === key);
          let add = Math.max(1, Math.floor(qty)); let clamped = false;
          if (extra.mode !== 'farmer') {
            const room = p.stock - shelfQty(cart, pid);
            if (room <= 0) return { ok: false, msg: p.stock === 0 ? 'Out of stock' : `Only ${p.stock} in stock — already in your basket` };
            if (add > room) { add = room; clamped = true; }
          }
          if (i >= 0) cart[i] = { ...cart[i], qty: cart[i].qty + add };
          else cart.push({ key, pid, qty: add, price, clubId: extra.clubId, mode: extra.mode || 'retail', fid: extra.fid, moq: extra.moq });
          set({ cart }); syncCart();
          return { ok: true, clamped, msg: clamped ? `Only ${p.stock} in stock — quantity adjusted` : '' };
        },
        setQty: (key, qty) => {
          const s = get(); const l = s.cart.find((x) => x.key === key); if (!l) return;
          let q = Math.max(l.moq || 1, Math.floor(qty) || 1);
          if (l.mode !== 'farmer') { const p = s.products.find((x) => x.id === l.pid); const cap = Math.max(1, (p?.stock ?? q) - shelfQty(s.cart, l.pid, key)); q = Math.min(q, cap); }
          set({ cart: s.cart.map((x) => (x.key === key ? { ...x, qty: q } : x)) }); syncCart();
        },
        removeLine: (key) => { set({ cart: get().cart.filter((l) => l.key !== key) }); syncCart(); },
        clearCart: () => { set({ cart: [], couponCode: null }); syncCart(); },
        // coupon rules are decided by the server; the browser only displays the result
        applyCoupon: async (raw) => {
          const code = raw.trim().toUpperCase(); const s = get();
          if (!s.user) return { ok: false, msg: 'Sign in to apply a coupon' };
          try {
            await post('/coupons/validate', { code, lines: s.cart.map((l) => ({ pid: l.pid, qty: l.qty, mode: l.mode || 'retail' })) });
            if (!s.coupons.some((c) => c.code === code)) { const cp = await GET('/coupons'); set({ coupons: cp.coupons, myCoupons: cp.mine }); }
            set({ couponCode: code }); syncCart(); return { ok: true, msg: `${code} applied` };
          } catch (e) { return { ok: false, msg: errMsg(e) }; }
        },
        removeCoupon: () => { set({ couponCode: null }); syncCart(); },
        validateCart: () => {
          const s = get();
          for (const l of s.cart) {
            const p = s.products.find((x) => x.id === l.pid);
            if (!p) return 'An item in your basket is no longer available';
            if (l.mode !== 'farmer' && shelfQty(s.cart, l.pid) > p.stock) return p.stock === 0 ? `${p.en} is out of stock` : `Only ${p.stock} ${p.en} left in stock — please reduce the quantity`;
          }
          return calcTotals(s.cart, s.coupons.find((c) => c.code === s.couponCode)).error;
        },
        // creates the order on the server; for ONLINE opens Razorpay and waits for the server to verify the payment
        placeOrder: async ({ method, address }) => {
          const s = get();
          const r = await guard(() => post('/orders', { lines: s.cart.map((l) => ({ pid: l.pid, qty: l.qty, mode: l.mode || 'retail', clubId: l.clubId })), couponCode: s.couponCode, address, method }), true);
          if (r.ok === false) { await get().refreshCatalog(); return { error: r.error }; }
          let order = r.order;
          if (method === 'ONLINE') {
            const res = await collectPayment(r.payment, s.user, `Order ${order.id}`);
            if (!res.ok) { await get().refreshCatalog(); return { error: res.reason || 'Payment failed' }; }
          }
          set({ cart: [], couponCode: null }); syncCart();
          await get().refreshOrders(); // one quick call so the success screen has the full order…
          get().refreshUser(); get().refreshCatalog(); // …everything else refreshes in the background
          order = get().orders.find((o) => o.id === order.id) || order;
          return { order, earned: Math.floor(order.total / 10), eligible: order.total >= 1000 };
        },
        // moves the order forward one stage; the UI updates instantly and rolls back if the server refuses
        advanceOrder: async (id) => {
          const prev = get().orders;
          const bump = (i) => (i.stage < 6 ? { ...i, stage: i.stage + 1 } : i);
          set({ orders: prev.map((o) => { if (o.id !== id) return o; const items = o.items.map(bump); return { ...o, items, stage: Math.min(...items.map((i) => i.stage)) }; }) });
          const r = await guard(() => post(`/orders/${id}/advance`));
          if (r?.ok === false) { set({ orders: prev }); return false; }
          get().refreshOrders(); return true;
        },
        advanceRequest: async (id) => {
          const prev = get().requests;
          set({ requests: prev.map((r) => (r.id === id && (r.stage || 0) < 6 ? { ...r, stage: (r.stage || 0) + 1 } : r)) });
          const r = await guard(() => post(`/farmers/requests/${id}/advance`));
          if (r?.ok === false) { set({ requests: prev }); return false; }
          return true;
        },
        cancelOrder: async (id) => { const r = await guard(() => post(`/orders/${id}/cancel`)); await get().refreshUser(); return r; },

        // ---------- subscriptions ----------
        addSub: async ({ items, durM, freq }) => {
          const s = get(); const r = await guard(() => post('/subscriptions', { items, durM, freq }), true); if (r.ok === false) return r;
          const res = await collectPayment(r.payment, s.user, 'Subscription — first instalment');
          await get().refreshUser(); return res.ok ? { ok: true } : { ok: false, error: res.reason };
        },
        setSubStatus: async (id, status) => { const a = { paused: 'pause', active: 'resume', cancelled: 'cancel' }[status]; await guard(() => post(`/subscriptions/${id}/${a}`)); await get().refreshUser(); },

        // ---------- Food Clubs ----------
        joinClub: async (id) => {
          const s = get(); if (!s.user) return { ok: false, error: 'Please sign in to join a club' };
          const j = await guard(() => post(`/clubs/${id}/join`), true); if (j.ok === false) { get().notify(j.error, 'err'); return j; }
          const res = await collectPayment(j.payment, s.user, 'Food Club');
          await Promise.all([get().refreshUser(), get().refreshCatalog()]);
          if (!res.ok) return { ok: false, cancelled: true, error: res.reason };
          return { ok: true, filled: get().clubs.find((c) => c.id === id)?.status === 'filled' };
        },
        refundMembership: async (mid) => { try { const r = await post(`/clubs/memberships/${mid}/refund`); await Promise.all([get().refreshUser(), get().refreshCatalog()]); return { ok: true, ...r }; } catch (e) { return { ok: false, error: errMsg(e) }; } },
        settleClubs: async () => { // server settles expired clubs; we just re-read
          const before = get().vault[get().user?.id]?.balance || 0;
          const c = await guard(() => GET('/clubs'), true); if (Array.isArray(c)) set({ clubs: c });
          if (get().user?.role === 'customer') { const cl = await guard(() => GET('/clubs/me/memberships'), true); if (cl.memberships) { const gained = cl.vault.balance - before; set({ memberships: cl.memberships, vault: { [get().user.id]: cl.vault } }); if (gained > 0 && before >= 0) get().notify(`${inr(gained)} credited to your Vault — a club you joined did not fill in time`); } }
          return 0;
        },
        fastForwardClub: async (id) => { await guard(() => post(`/clubs/${id}/dev/fast-forward`)); return get().settleClubs(); }, // development builds only
        createClub: async (c) => { const r = await guard(() => post('/clubs', c)); if (r.ok === false) return null; await get().refreshCatalog(); return r.id; },

        // ---------- reviews & rewards ----------
        addReview: async ({ sellerId, rating, text }) => { const r = await guard(() => post('/reviews', { targetId: sellerId, rating, text })); if (r.ok !== false) await get().refreshCatalog(); return r; },
        spinWheel: async () => { const r = await guard(() => post('/rewards/spin'), true); return r; },
        submitQuiz: async (answers) => { const r = await guard(() => post('/rewards/quiz', { answers })); await get().refreshUser(); return r; },
        claimChallenge: async (id) => { const r = await guard(() => post(`/rewards/challenges/${id}/claim`)); await get().refreshUser(); return r; },
        redeemPoints: async () => { const r = await guard(() => post('/rewards/redeem')); await get().refreshUser(); return r; },
        devGrantSpin: async () => { await guard(() => post('/rewards/dev/grant-spin')); await get().refreshUser(); },
        refreshRewards: async () => get().refreshUser(),

        // ---------- seller / farmer / admin ----------
        createCoupon: async (c) => { const r = await guard(() => post('/admin/coupons', { code: c.code, type: c.type, value: c.value, min: c.min, max: c.max, label: c.label })); await get().refreshUser(); return r; },
        toggleCoupon: async (code) => { await guard(() => patch(`/admin/coupons/${code}/toggle`)); await get().refreshUser(); },
        setOffer: async (pid, p) => { set({ offers: { ...get().offers, [pid]: { ...get().offers[pid], ...p } } }); const r = await guard(() => put(`/farmers/me/offers/${pid}`, p)); if (r.ok === false) get().refreshUser(); },
        setStock: async (id, stock) => { set({ products: get().products.map((p) => (p.id === id ? { ...p, stock: Math.max(0, stock) } : p)) }); const r = await guard(() => patch(`/products/${id}`, { stock: Math.max(0, stock) })); if (r.ok === false) get().refreshCatalog(); },
        setPrice: async (id, price) => { const v = Math.max(1, price); set({ products: get().products.map((p) => (p.id === id ? { ...p, price: v } : p)) }); const r = await guard(() => patch(`/products/${id}`, { price: v })); if (r.ok === false) get().refreshCatalog(); },
        addProduct: async (p) => { const r = await guard(() => post('/products', { en: p.en, hi: p.hi, cat: p.cat, price: p.price, unit: p.unit, emoji: p.emoji, origin: p.origin, stock: p.stock, badge: p.badge, tags: p.tags })); await get().refreshCatalog(); return r; },
        removeProduct: async (id) => { await guard(() => del(`/products/${id}`)); await get().refreshCatalog(); },
        toggleFeatured: async (id) => { const p = get().products.find((x) => x.id === id); await guard(() => patch(`/products/${id}`, { featured: !p.featured })); await get().refreshCatalog(); },
        setUserStatus: async (id, status) => { await guard(() => patch(`/admin/users/${id}/status`, { status })); await get().refreshUser(); },
        respondRequest: async (id, status) => { await guard(() => patch(`/farmers/requests/${id}`, { status })); await get().refreshUser(); },
        addHarvest: async (h) => { await guard(() => post('/farmers/me/harvests', { crop: h.crop, qty: h.qty, price: h.price, loc: h.loc, status: h.status })); await get().refreshUser(); },
        resetDemo: () => { localStorage.removeItem('prakriti-store'); location.reload(); }, // clears only this browser's saved session/basket
      };
    },
    {
      name: 'prakriti-store', version: 6,
      skipHydration: true,
      // v6: business data now lives on the server; only session, language and basket persist locally
      migrate: () => ({}),
      partialize: (s) => ({ lang: s.lang, token: s.token, user: s.user, cart: s.cart, couponCode: s.couponCode }),
      onRehydrateStorage: () => (state) => { if (state?.token) setToken(state.token); },
    }
  )
);
setAuthExpiredHandler(() => { const s = useStore.getState(); if (s.user) { s.logout(); s.notify('Your session expired — please sign in again', 'err'); } });

import { useEffect, useState } from 'react';
const STATIC_NOW = Date.UTC(2026, 10, 1);
export function useNow(ms = 1000) {
  const [n, setN] = useState(STATIC_NOW);
  useEffect(() => { setN(Date.now()); const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]);
  return n;
}
