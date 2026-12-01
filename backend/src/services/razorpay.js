import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { config } from '../config.js';
import { HttpError } from '../lib.js';
let client = null; let override = null;
/** Tests inject a fake gateway client here. */
export const setGateway = (g) => { override = g; };
export const razorpayEnabled = () => !!override || !!(config.razorpay.keyId && config.razorpay.keySecret);
/** Dev/demo only: when no Razorpay keys are set (and not in production) payments run through a built-in fake gateway + fake QR checkout in the UI. */
export const fakePaymentsEnabled = () => !override && !razorpayEnabled() && config.demo;
const rnd = () => crypto.randomBytes(7).toString('hex');
const demoGateway = { orders: { create: async () => ({ id: `order_demo_${rnd()}` }) }, payments: { refund: async () => ({ id: `rfnd_demo_${rnd()}`, status: 'processed' }) } };
export function gateway() {
  if (override) return override;
  if (fakePaymentsEnabled()) return demoGateway;
  if (!razorpayEnabled()) throw new HttpError(503, 'Online payments are not configured on this server (set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET).', 'PAYMENTS_NOT_CONFIGURED');
  client ||= new Razorpay({ key_id: config.razorpay.keyId, key_secret: config.razorpay.keySecret });
  return client;
}
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
export const checkoutSignature = (orderId, paymentId, secret = config.razorpay.keySecret) => hmac(secret, `${orderId}|${paymentId}`);
export const verifyCheckoutSignature = (orderId, paymentId, sig, secret = config.razorpay.keySecret) => !!secret && !!sig && eq(checkoutSignature(orderId, paymentId, secret), sig);
export const verifyWebhookSignature = (rawBody, sig, secret = config.razorpay.webhookSecret) => !!secret && !!sig && eq(hmac(secret, rawBody), sig);
