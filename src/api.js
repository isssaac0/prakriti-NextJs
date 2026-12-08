// Thin fetch client for the Prakriti backend. Base URL: NEXT_PUBLIC_API_URL (default "/api", rewritten to :4000 by next.config.mjs in dev).
const BASE = process.env.NEXT_PUBLIC_API_URL || '/api';
let token = null; let onAuthExpired = () => {};
export const setToken = (t) => { token = t; };
export const setAuthExpiredHandler = (fn) => { onAuthExpired = fn; };
export class ApiError extends Error { constructor(message, status, code) { super(message); this.status = status; this.code = code; } }

export async function api(path, { method = 'GET', body, timeoutMs = 60000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(BASE + path, { method, signal: ctrl.signal, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch (err) {
    if (err?.name === 'AbortError') throw new ApiError('Server took too long to respond — please try again.', 0, 'TIMEOUT');
    throw new ApiError('Cannot reach the server — check your connection and try again.', 0, 'NETWORK');
  } finally {
    clearTimeout(timer);
  }
  let json = null; try { json = await res.json(); } catch { /* non-JSON error page */ }
  if (!res.ok || !json?.ok) {
    const e = new ApiError(json?.error?.message || `Request failed (${res.status})`, res.status, json?.error?.code);
    if (res.status === 401 && token && e.code === 'TOKEN_INVALID') onAuthExpired();
    throw e;
  }
  return json.data;
}
export const get = (p) => api(p); export const post = (p, body = {}) => api(p, { method: 'POST', body });
export const patch = (p, body) => api(p, { method: 'PATCH', body }); export const put = (p, body) => api(p, { method: 'PUT', body }); export const del = (p, body) => api(p, { method: 'DELETE', body });
