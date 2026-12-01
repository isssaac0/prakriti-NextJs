const apiTarget = process.env.API_PROXY_TARGET || process.env.NEXT_PUBLIC_PROXY_TARGET || 'http://localhost:4000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // When NEXT_PUBLIC_API_URL points directly to a full remote API URL, skip local /api proxying.
    if (process.env.NEXT_PUBLIC_API_URL && /^https?:\/\//.test(process.env.NEXT_PUBLIC_API_URL)) {
      return [];
    }
    return [
      {
        source: '/api/:path*',
        destination: `${apiTarget}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
