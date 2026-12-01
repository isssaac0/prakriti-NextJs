const env = process.env;
const prod = env.NODE_ENV === 'production';
const must = (k, dflt) => { const v = env[k] ?? dflt; if (v === undefined) throw new Error(`Missing env ${k}`); return v; };
export const config = {
  env: env.NODE_ENV || 'development', prod,
  port: Number(env.PORT || 4000),
  databaseUrl: must('DATABASE_URL', prod ? undefined : 'postgres://prk:prk@localhost:5432/prakriti_dev'),
  jwtSecret: must('JWT_SECRET', prod ? undefined : 'dev-only-secret-change-me-dev-only-secret'),
  jwtExpires: env.JWT_EXPIRES || '7d',
  corsOrigins: (env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173').split(',').map((s) => s.trim()),
  razorpay: { keyId: env.RAZORPAY_KEY_ID || '', keySecret: env.RAZORPAY_KEY_SECRET || '', webhookSecret: env.RAZORPAY_WEBHOOK_SECRET || '' },
  cloudinaryConfigured: !!env.CLOUDINARY_URL,
  // development-only conveniences (demo logins, demo spin). Never enabled in production, whatever the env says.
  demo: !prod && env.ENABLE_DEMO !== 'false',
};
if (prod && config.jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 chars in production');
