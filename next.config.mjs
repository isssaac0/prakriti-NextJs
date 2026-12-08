/** @type {import('next').NextConfig} */
const target = process.env.API_PROXY_TARGET || (process.env.NODE_ENV !== 'production' ? 'http://127.0.0.1:4000' : '');
export default {
  reactStrictMode: true,
  // dev: the browser talks to /api, Next forwards to the Express server (was the Vite proxy)
  async rewrites() { return target ? [{ source: '/api/:path*', destination: `${target}/api/:path*` }] : []; },
};
