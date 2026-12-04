/** @type {import('next').NextConfig} */
const apiTarget = process.env.API_PROXY_TARGET || process.env.NEXT_PUBLIC_PROXY_TARGET || 'http://localhost:4000';
const externalApiUrl = process.env.NEXT_PUBLIC_API_URL || '';

const nextConfig = {
  reactStrictMode: false,
  async rewrites() {
    if (externalApiUrl.startsWith('http://') || externalApiUrl.startsWith('https://')) {
      return [];
    }
    return [
      {
        source: '/api/:path*',
        destination: `${apiTarget.replace(/\/$/, '')}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
