import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Canonical checklist URLs. The old paths keep working via permanent
  // redirects so existing bookmarks/links do not break.
  async redirects() {
    return [
      { source: '/admin', destination: '/admin/dashboard', permanent: true },
      { source: '/operator', destination: '/operator/dashboard', permanent: true },
      { source: '/categories', destination: '/waste-categories', permanent: true },
      {
        source: '/dashboard/requests/new',
        destination: '/dashboard/request-pickup',
        permanent: true,
      },
    ];
  },
  // Conservative headers only: no inline-script CSP here because Next and the
  // Google OAuth flow need a nonce-based policy that this phase does not add.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },
};

export default nextConfig;
