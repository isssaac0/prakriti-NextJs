// Razorpay Checkout glue. The secret key never reaches the browser; the server creates the order and verifies the signature.
import { post } from './api';
let loading = null;
const loadScript = () => (loading ||= new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = resolve; s.onerror = () => { loading = null; reject(new Error('Could not load Razorpay Checkout — check your connection.')); };
  document.head.appendChild(s);
}));

/** Opens Razorpay for a server-created payment, then asks the server to verify it. Resolves { ok, status?, reason? }. Never trusts the browser's "success". */
export async function collectPayment(payment, user, desc = 'Prakriti order') {
  if (payment.demo) return collectFake(payment, desc);
  await loadScript();
  const outcome = await new Promise((resolve) => {
    let lastFail = null;
    const rz = new window.Razorpay({
      key: payment.keyId, amount: payment.amount, currency: payment.currency, order_id: payment.razorpayOrderId, name: 'Prakriti', description: desc,
      prefill: { name: user?.name, email: user?.email }, theme: { color: '#0F3D2A' },
      handler: (resp) => resolve({ ok: true, resp }),
      modal: { ondismiss: () => resolve({ ok: false, reason: lastFail || 'Payment window closed' }) },
    });
    // Don't resolve on payment.failed — Razorpay keeps the modal open so the user can retry with another method (e.g. Netbanking).
    rz.on('payment.failed', (r) => { lastFail = r?.error?.description || 'Payment failed'; });
    rz.open();
  });
  if (!outcome.ok) { await post(`/payments/${payment.razorpayOrderId}/cancel`, { reason: outcome.reason }).catch(() => {}); return { ok: false, reason: outcome.reason }; }
  try { const v = await post('/payments/verify', outcome.resp); return { ok: v.status === 'PAID', status: v.status }; }
  catch (e) { return { ok: false, reason: e.message }; }
}

// Demo gateway: <FakePay/> (mounted in App) listens for this event, shows a fake QR, and reports the outcome.
async function collectFake(payment, desc) {
  const outcome = await new Promise((resolve) => window.dispatchEvent(new CustomEvent('prk-fakepay', { detail: { payment, desc, resolve } })));
  try {
    const v = await post('/payments/demo-resolve', { razorpay_order_id: payment.razorpayOrderId, outcome: outcome.ok ? 'success' : 'fail' });
    return v.status === 'PAID' ? { ok: true, status: v.status } : { ok: false, reason: outcome.reason || 'Payment failed' };
  } catch (e) { return { ok: false, reason: e.message }; }
}
