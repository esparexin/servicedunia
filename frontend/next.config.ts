import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@servicedunia/contracts'],
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
  },
  async redirects() {
    return [
      {
        source: '/book',
        destination: '/contact',
        permanent: true,
      },
      {
        source: '/services/laptop-repair/laptop-keyboard-trackpad-hinge-repair',
        destination: '/services/laptop-repair/laptop-keyboard-trackpad-repair-macherla',
        permanent: true,
      },
      {
        source: '/services/laptop-repair/laptop-overheating-fan-liquid-spill-service',
        destination: '/services/laptop-repair/laptop-overheating-fan-cooling-service-macherla',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/admin/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/desk/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, private' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/jobsheet/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, private' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
    ];
  },
};

export default nextConfig;
