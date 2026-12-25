/** @type {import('next').NextConfig} */
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
  buildExcludes: [/middleware-manifest\.json$/],
});

const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  compress: true,
  productionBrowserSourceMaps: false,

  experimental: {
    // Share-card images (app/og/**) read their fonts from disk at runtime.
    outputFileTracingIncludes: {
      '/og/**/*': ['./src/lib/og/fonts/**/*'],
      '/opengraph-image': ['./src/lib/og/fonts/**/*'],
    },
  },

  // Permanent redirects for retired routes
  async redirects() {
    return [
      {
        // Old client-only showcase of the Planet of the Day / Planetary Hour /
        // Transit cards — a near-duplicate of the homepage's Planetary tab.
        source: '/planetary',
        destination: '/',
        permanent: true,
      },
      {
        // Apex -> www canonicalisation, handled in the app so that the Android
        // App Links / iOS association files can be served from the apex host
        // WITHOUT a redirect (Google's verifier fails on any redirect). This only
        // takes effect once the Vercel domain-level asrar.app -> www redirect is
        // removed; until then Vercel redirects first and this rule is never hit.
        source: '/:path((?!\\.well-known/(?:assetlinks\\.json|apple-app-site-association)$).*)',
        has: [{ type: 'host', value: 'asrar.app' }],
        destination: 'https://www.asrar.app/:path',
        permanent: true,
      },
    ];
  },

  // Rewrites - Email verification redirect
  async rewrites() {
    return [
      {
        source: '/auth/verify',
        destination: '/auth/verify.html',
      },
    ];
  },

  // Security Headers - DevSecOps Best Practices
  async headers() {
    return [
      {
        source: '/.well-known/apple-app-site-association',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/json',
          },
        ],
      },
      {
        source: '/.well-known/assetlinks.json',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/json',
          },
        ],
      },
      {
        source: '/:path*',
        headers: [
          // Content Security Policy - Prevent XSS and data injection attacks
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self' https://www.asrar.app https://asrar.app",
              `script-src 'self' ${process.env.NODE_ENV === 'production' ? '' : "'unsafe-eval' "}'unsafe-inline' https://vercel.live https://*.vercel.live https://www.googletagmanager.com https://www.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://www.asrar.app https://asrar.app`, // 'unsafe-eval' only in dev (HMR); production needs none. 'unsafe-inline' stays: Next inline bootstrap scripts, no nonce yet
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://www.asrar.app https://asrar.app", // Allow Google Fonts
              "img-src 'self' data: https: https://www.asrar.app https://asrar.app",
              "font-src 'self' data: https://fonts.gstatic.com https://www.asrar.app https://asrar.app", // Allow Google Fonts
              "connect-src 'self' https://azjgakbhovanweelkezt.supabase.co wss://azjgakbhovanweelkezt.supabase.co https://api.supabase.co https://generativelanguage.googleapis.com https://nominatim.openstreetmap.org https://api.quran.com https://api.alquran.cloud https://vercel.live https://*.vercel.live https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://www.googletagmanager.com https://*.clarity.ms https://c.bing.com https://www.asrar.app https://asrar.app", // Add Supabase, Google AI, OpenStreetMap, Quran APIs, Vercel Live, and the asrar.app origins
              "frame-src 'self' https://vercel.live https://*.vercel.live https://www.youtube-nocookie.com", // Allow Vercel Live frames and YouTube video embeds
              "frame-ancestors 'none'", // Prevent clickjacking
              "base-uri 'self' https://www.asrar.app https://asrar.app",
              "form-action 'self' https://www.asrar.app https://asrar.app",
            ].join('; '),
          },
          // Prevent clickjacking attacks
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          // Prevent MIME type sniffing
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          // Hide Next.js powered-by header
          {
            key: 'X-Powered-By',
            value: '', // Remove the header by setting empty value
          },
          // Permissions Policy - Restrict browser features
          {
            key: 'Permissions-Policy',
            value: [
              'camera=()',
              'microphone=()',
              'geolocation=(self)',
              'payment=()',
              'usb=()',
              'magnetometer=()',
              'gyroscope=()',
              'accelerometer=()',
            ].join(', '),
          },
          // Cross-Origin policies - Relaxed for Vercel Live compatibility
          {
            key: 'Cross-Origin-Embedder-Policy',
            value: 'unsafe-none',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Cross-Origin-Resource-Policy',
            value: 'cross-origin',
          },
          // Referrer Policy - Control referrer information
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          // Strict Transport Security - Enforce HTTPS
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
        ],
      },
    ]
  },

  // Remove X-Powered-By header
  poweredByHeader: false,
}

module.exports = withPWA(nextConfig)
