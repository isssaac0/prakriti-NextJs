import { config } from '../config.js';
import { HttpError } from '../lib.js';

const ROLE_LABELS = { CUSTOMER: 'Customer', SELLER: 'Seller', FARMER: 'Farmer' };

const ejsCfg = () => ({
  serviceId: process.env.EMAILJS_SERVICE_ID || '',
  templateId: process.env.EMAILJS_TEMPLATE_ID || '',
  publicKey: process.env.EMAILJS_PUBLIC_KEY || '',
  privateKey: process.env.EMAILJS_PRIVATE_KEY || '',
});

export const emailjsServerConfigured = () => {
  const c = ejsCfg();
  return Boolean(c.serviceId && c.templateId && c.publicKey && c.privateKey);
};

/** Sends an OTP email securely from the backend via EmailJS HTTPS API (OTP never leaves the server). */
export async function dispatchOtpEmail({ toEmail, toName, otp, role }) {
  const c = ejsCfg();
  const roleLabel = ROLE_LABELS[role] || 'Member';
  if (emailjsServerConfigured()) {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: c.serviceId,
        template_id: c.templateId,
        user_id: c.publicKey,
        accessToken: c.privateKey,
        template_params: {
          to_email: toEmail,
          email: toEmail,
          to_name: toName,
          user_name: toName,
          otp,
          passcode: otp,
          role: roleLabel,
          role_label: roleLabel,
          time: '10 minutes',
          expires_in: '10 minutes',
          app_name: 'Prakriti',
        },
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.error('[EmailJS error]', res.status, txt);
      throw new HttpError(502, 'Could not send verification email right now — please try again shortly', 'EMAIL_SEND_FAILED');
    }
    return { delivery: 'server' };
  }

  if (config.prod) {
    throw new HttpError(503, 'Email OTP delivery is not configured (set EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY)', 'EMAIL_NOT_CONFIGURED');
  }

  if (process.env.NODE_ENV !== 'test') {
    console.info(`\n[Prakriti DEV OTP] Email: ${toEmail} (${roleLabel}) | Code: ${otp} (valid 10m)\n`);
  }
  return { delivery: 'dev' };
}
