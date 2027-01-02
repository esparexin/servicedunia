import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

function resolveApiOrigin(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').origin;
  } catch {
    return 'http://localhost:5000';
  }
}

const API_ORIGIN = resolveApiOrigin();
const IS_DEV = process.env.NODE_ENV !== 'production';
const CSP_HEADER = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${IS_DEV ? " 'unsafe-eval'" : ''} https://www.googletagmanager.com https://www.google-analytics.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  'frame-src https://www.google.com https://maps.google.com',
  `connect-src 'self' ${API_ORIGIN} https://api.servicedunia.com https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export default function createNextConfig(phase: string): NextConfig {
  return {
    // Isolate dev artifacts so running `next build` (.next) never corrupts an active `next dev` session.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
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
      const privateNoStoreHeaders = [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, private' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ];
      return [
        {
          source: '/:path*',
          headers: [
            { key: 'Content-Security-Policy', value: CSP_HEADER },
            { key: 'X-Frame-Options', value: 'DENY' },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          ],
        },
        { source: '/admin/:path*', headers: privateNoStoreHeaders },
        { source: '/desk/:path*', headers: privateNoStoreHeaders },
        { source: '/jobsheet/:path*', headers: privateNoStoreHeaders },
        { source: '/quote/basket', headers: privateNoStoreHeaders },
        { source: '/quote/search', headers: privateNoStoreHeaders },
        { source: '/quote/history', headers: privateNoStoreHeaders },
        { source: '/quote/history/:path*', headers: privateNoStoreHeaders },
        { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      ];
    },
  };
}
