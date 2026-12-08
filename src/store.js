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
        lang: 'en', token: null, user: null, ready: false, config: { demo: false, razorpay: false },
        cart: [], couponCode: null, coupons: [], offers: {}, myCoupons: [], orders: [], subs: [], clubs: [], memberships: [], vault: {},
        reviews: [], points: 0, spins: 0, quizDone: false, claimed: [], products: [], sellers: [], farmers: [], users: [], harvests: [], requests: [], settlements: [], ecoSaved: 0, communityEcoKg: 0,
        toast: null, cartOpen: false,

        setLang: (lang) => set({ lang }),
        notify: (msg, kind = 'ok') => { set({ toast: { msg, kind, id: Math.random() } }); },
        setCartOpen: (cartOpen) => set({ cartOpen }),

        // ---------- loading ----------
        bootstrap: async () => {
          setToken(get().token);
          const d = await guard(() => GET('/bootstrap'), true);
          if (d.ok === false) { set({ ready: true }); get().notify(d.error, 'err'); return; }
          set({ products: d.products, offers: d.offers, clubs: d.clubs, reviews: d.reviews, coupons: d.coupons, sellers: d.sellers || [], farmers: d.farmers || [], communityEcoKg: d.ecoKg || 0, config: d.config, ready: true });
          if (get().token) await get().refreshUser();
        },
        // reload everything that belongs to the signed-in user (role-scoped on the server)
        refreshUser: async () => {
          const u = get().user; if (!u) return;
          const role = u.role; const next = {};
          try {
            const me = await GET('/auth/me'); next.user = { ...u, ...me.user };
            next.orders = await GET('/orders');
            if (role === 'customer') {
              const [rw, cl, subs, cp, eco] = await Promise.all([GET('/rewards/me'), GET('/clubs/me/memberships'), GET('/subscriptions'), GET('/coupons'), GET('/eco/me')]);
              const nextCoupons = cp.coupons || [];
              const curCode = get().couponCode;
              const stillValid = !curCode || nextCoupons.some((c) => c.code === curCode);
              Object.assign(next, { points: rw.points, spins: rw.spins, quizDone: rw.quizDone, claimed: rw.claimed, myCoupons: rw.myCoupons, memberships: cl.memberships, vault: { [u.id]: cl.vault }, subs, coupons: nextCoupons, ecoSaved: eco.plasticSavedKg, ...(stillValid ? {} : { couponCode: null }) });
            }
            if (role === 'farmer') { const [h, r, o, st] = await Promise.all([GET('/farmers/me/harvests'), GET('/farmers/me/requests'), GET('/farmers/me/offers'), GET('/farmers/me/settlements')]); Object.assign(next, { harvests: h, requests: r, settlements: st }); next.offers = { ...get().offers, ...o }; }
            if (role === 'admin') { const [us, cp] = await Promise.all([GET('/admin/users'), GET('/admin/coupons')]); Object.assign(next, { users: us, coupons: cp }); }
            set(next);
          } catch (e) { if (e.status === 401) get().logout(); }
        },
        refreshCatalog: async () => {
          const d = await guard(() => GET('/bootstrap'), true);
          if (d.ok === false) return;
          const u = get().user;
          const patch = { products: d.products, offers: { ...d.offers, ...(u?.role === 'farmer' ? get().offers : {}) }, clubs: d.clubs, reviews: d.reviews, sellers: d.sellers || get().sellers, farmers: d.farmers || get().farmers, communityEcoKg: d.ecoKg ?? get().communityEcoKg };
          if (!u) patch.coupons = d.coupons;
          set(patch);
        },
        refreshCoupons: async () => {
          const u = get().user;
          if (!u || u.role !== 'customer') return;
          const cp = await guard(() => GET('/coupons'), true);
          if (cp.coupons) {
            const cur = get().couponCode;
            const valid = !cur || cp.coupons.some((c) => c.code === cur);
            set({ coupons: cp.coupons, myCoupons: cp.mine || [], ...(valid ? {} : { couponCode: null }) });
          }
        },
        // light status re-check so a seller/farmer sees admin approval without reloading the page
        syncSession: async () => {
          const u = get().user; if (!u || !get().token) return;
          try {
            const me = await GET('/auth/me'); const was = u.status; const now = me.user.status;
            if (now !== was || me.user.farmerId !== u.farmerId || me.user.sellerId !== u.sellerId) {
              set({ user: { ...get().user, ...me.user } });
              if (was === 'pending' && now === 'active') { await get().refreshUser(); get().notify('Your account has been approved — you can now list products'); }
            }
          } catch (e) { if (e.status === 401) get().logout(); }
        },
        // background catalogue refresh: same data as refreshCatalog, but only touches state when something actually changed
        pollCatalog: async () => {
          const d = await guard(() => GET('/bootstrap'), true); if (d.ok === false) return;
          const s = get();
          const next = { products: d.products, offers: { ...d.offers, ...(s.user?.role === 'farmer' ? s.offers : {}) }, clubs: d.clubs, reviews: d.reviews, sellers: d.sellers || s.sellers, farmers: d.farmers || s.farmers, communityEcoKg: d.ecoKg ?? s.communityEcoKg, ...(s.user ? {} : { coupons: d.coupons }) };
          const sig = (o) => JSON.stringify([o.products, o.offers, o.clubs, o.reviews, o.sellers, o.farmers]);
          if (sig(next) !== sig(s)) set(next);
        },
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
          await Promise.all([get().refreshUser(), get().refreshCatalog()]);
          return { ok: true, user };
        },
        login: async ({ email, password, role }) => guard(async () => get()._session(await post('/auth/login', { email, password, role: role?.toUpperCase() }))),
        sendOtp: async ({ name, email, role }) => guard(() => post('/auth/send-otp', { name, email, role: role?.toUpperCase() })),
        // registering never signs the person in — they sign in afterwards
        register: async (payload) => guard(async () => {
          const d = await post('/auth/register', { ...payload, role: payload.role?.toUpperCase() });
          await get().refreshCatalog();
          return { ok: true, user: d.user };
        }),
        demoLogin: async (role) => guard(async () => get()._session(await post('/auth/demo-login', { role: role.toUpperCase() }))),
        logout: () => { setToken(null); set({ token: null, user: null, cart: [], couponCode: null, cartOpen: false, orders: [], subs: [], memberships: [], vault: {}, points: 0, spins: 0, quizDone: false, claimed: [], myCoupons: [], users: [], harvests: [], requests: [], settlements: [], ecoSaved: 0 }); get().refreshCatalog(); },
        updateProfile: async (payload) => guard(async () => {
          const d = await patch('/users/me', payload);
          set({ user: { ...get().user, ...d.user } });
          await get().refreshCatalog();
          return { ok: true, user: d.user };
        }),
        deleteAccount: async ({ password, confirm }) => guard(async () => {
          await del('/users/me', { password, confirm });
          get().logout();
          return { ok: true };
        }, true),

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
        removeLine: (key) => { const cart = get().cart.filter((l) => l.key !== key); set({ cart, ...(cart.length ? {} : { couponCode: null }) }); syncCart(); },
        clearCart: () => { set({ cart: [], couponCode: null }); syncCart(); },
        // coupon rules are decided by the server; only 1 coupon is allowed per checkout
        applyCoupon: async (raw) => {
          const code = String(raw || '').trim().toUpperCase(); const s = get();
          if (!code) return { ok: false, msg: 'Enter a coupon code' };
          if (!s.user) return { ok: false, msg: 'Sign in to apply a coupon' };
          if (s.couponCode) {
            if (s.couponCode === code) return { ok: false, msg: `${code} is already applied` };
            return { ok: false, msg: `Only 1 coupon can be applied per checkout — remove ${s.couponCode} first` };
          }
          try {
            const res = await post('/coupons/validate', { code, lines: s.cart.map((l) => ({ pid: l.pid, qty: l.qty, mode: l.mode || 'retail', clubId: l.clubId })) });
            if (res?.coupon && !s.coupons.some((c) => c.code === code)) set({ coupons: [...s.coupons, res.coupon] });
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
          await Promise.all([get().refreshUser(), get().refreshCatalog()]);
          order = get().orders.find((o) => o.id === order.id) || order;
          return { order, earned: Math.floor(order.total / 10), eligible: order.total >= 1000 };
        },
        advanceOrder: async (id) => { await guard(() => post(`/orders/${id}/advance`)); await get().refreshOrders(); },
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
          const uid = get().user?.id;
          const hadVault = Boolean(uid && get().vault[uid]);
          const before = (uid && get().vault[uid]?.balance) || 0;
          const c = await guard(() => GET('/clubs'), true); if (Array.isArray(c)) set({ clubs: c });
          if (get().user?.role === 'customer') {
            const cl = await guard(() => GET('/clubs/me/memberships'), true);
            if (cl.memberships) {
              const gained = cl.vault.balance - before;
              set({ memberships: cl.memberships, vault: { [uid]: cl.vault } });
              if (hadVault && gained > 0) get().notify(`${inr(gained)} credited to your Vault — a club you joined did not fill in time`);
            }
          }
          return 0;
        },
        fastForwardClub: async (id) => { await guard(() => post(`/clubs/${id}/dev/fast-forward`)); return get().settleClubs(); }, // development builds only
        createClub: async (c) => { const r = await guard(() => post('/clubs', c)); if (r.ok === false) return null; await get().refreshCatalog(); return r.id; },
        deleteClub: async (id) => { const r = await guard(() => del(`/clubs/${id}`)); if (r.ok === false) return { ok: false, error: r.error }; await Promise.all([get().refreshUser(), get().refreshCatalog()]); return { ok: true, ...r }; },

        // ---------- reviews & rewards ----------
        addReview: async ({ sellerId, rating, text }) => { const r = await guard(() => post('/reviews', { targetId: sellerId, rating, text })); if (r.ok !== false) await get().refreshCatalog(); return r; },
        spinWheel: async () => { const r = await guard(() => post('/rewards/spin'), true); return r; },
        submitQuiz: async (answers) => { const r = await guard(() => post('/rewards/quiz', { answers })); await get().refreshUser(); return r; },
        claimChallenge: async (id) => { const r = await guard(() => post(`/rewards/challenges/${id}/claim`)); await get().refreshUser(); return r; },
        redeemPoints: async () => { const r = await guard(() => post('/rewards/redeem')); await get().refreshUser(); return r; },
        devGrantSpin: async () => { await guard(() => post('/rewards/dev/grant-spin')); await get().refreshUser(); },
        refreshRewards: async () => get().refreshUser(),

        // ---------- seller / farmer / admin ----------
        createCoupon: async (c) => {
          const payload = { code: c.code, type: c.type, value: c.value, min: c.min, max: c.max, perUserLimit: c.perUserLimit ?? 1, label: c.label };
          if (c.usageLimit) payload.usageLimit = c.usageLimit;
          if (c.expiresAt) payload.expiresAt = c.expiresAt;
          if (c.ownerEmail) payload.ownerEmail = c.ownerEmail;
          const r = await guard(() => post('/admin/coupons', payload));
          if (r.ok !== false) await get().refreshUser();
          return r;
        },
        toggleCoupon: async (code) => { await guard(() => patch(`/admin/coupons/${code}/toggle`)); await get().refreshUser(); },
        allotCoupon: async (code, email) => { const r = await guard(() => post(`/admin/coupons/${code}/allot`, { email })); if (r.ok !== false) await get().refreshUser(); return r; },
        deleteCoupon: async (code) => { const r = await guard(() => del(`/admin/coupons/${code}`)); if (r.ok !== false) await get().refreshUser(); return r; },
        setOffer: async (pid, p) => {
          const prev = get().offers[pid];
          set({ offers: { ...get().offers, [pid]: { fid: get().user?.farmerId, active: true, days: '3–5', stock: 100, ...prev, ...p } } });
          const r = await guard(() => put(`/farmers/me/offers/${pid}`, p));
          if (r.ok === false) await Promise.all([get().refreshUser(), get().refreshCatalog()]);
          else await Promise.all([get().refreshCatalog(), get().refreshUser()]);
          return r;
        },
        deleteOffer: async (pid) => {
          const r = await guard(() => del(`/farmers/me/offers/${pid}`));
          if (r.ok !== false) await Promise.all([get().refreshCatalog(), get().refreshUser()]);
          return r;
        },
        addFarmerProduct: async (p) => {
          const r = await guard(() => post('/farmers/me/products', p));
          if (r.ok !== false) await Promise.all([get().refreshCatalog(), get().refreshUser()]);
          return r;
        },
        updateHarvest: async (id, data) => { const r = await guard(() => patch(`/farmers/me/harvests/${id}`, data)); if (r.ok !== false) await get().refreshUser(); return r; },
        deleteHarvest: async (id) => { const r = await guard(() => del(`/farmers/me/harvests/${id}`)); if (r.ok !== false) await get().refreshUser(); return r; },
        sendWholesaleRequest: async (fid, data) => guard(() => post(`/farmers/${fid}/requests`, data)),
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
      // v6: business data now lives on the server; only session, language and basket persist locally
      migrate: () => ({}),
      partialize: (s) => ({ lang: s.lang, token: s.token, user: s.user, cart: s.cart, couponCode: s.couponCode }),
      onRehydrateStorage: () => (state) => { if (state?.token) setToken(state.token); },
    }
  )
);
setAuthExpiredHandler(() => { const s = useStore.getState(); if (s.user) { s.logout(); s.notify('Your session expired — please sign in again', 'err'); } });

import { useEffect, useState } from 'react';
export function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setN(Date.now()), ms); return () => clearInterval(i); }, [ms]);
  return n;
}
