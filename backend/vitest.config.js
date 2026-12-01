import { defineConfig } from 'vitest/config';
export default defineConfig({ test: {
  globalSetup: ['tests/global-setup.js'], fileParallelism: false, testTimeout: 20000, hookTimeout: 60000,
  env: { NODE_ENV: 'test', DATABASE_URL: process.env.TEST_DATABASE_URL || 'postgres://prk:prk@localhost:5432/prakriti_test', RAZORPAY_KEY_ID: 'rzp_test_key', RAZORPAY_KEY_SECRET: 'test_secret_value', RAZORPAY_WEBHOOK_SECRET: 'whsec_test', ENABLE_DEMO: 'true' },
} });
