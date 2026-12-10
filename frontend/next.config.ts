import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@servicedunia/contracts'],
  async redirects() {
    return [
      {
        source: '/book',
        destination: '/contact',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
