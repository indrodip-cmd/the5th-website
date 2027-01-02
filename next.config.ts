import type { NextConfig } from "next";

/* Static marketing pages live in /public (served verbatim, pixel-for-pixel).
   These rewrites give them clean URLs and resolve their /public/* asset
   references. The Next app owns /quiz, /admin, and /api. */
const MARKETING_PAGES = [
  'about', 'fast-forward', 'collective', 'resources', 'programs', 'free-chapter', 'ai', 'start',
  'privacy', 'terms', 'refund', 'disclaimer', 'data', 'california', 'free-gift', 'quantum', 'quantum/watch', 'quantum/apply', 'anti-gravity', 'gravity', 'gravity/apply', 'gravity/not-yet', 'gravity/thank-you',
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The download route reads these PDFs at runtime, so they must ship with the function.
  outputFileTracingIncludes: {
    '/api/book/download': ['./ebook/expertise-to-income.pdf', './public/documents/expertise-to-income-chapter-1.pdf'],
    '/api/quiz/submit': ['./lib/quiz/fonts/*', './public/images/the5th-global-logo-white.png'],
    '/api/quiz/pdf': ['./lib/quiz/fonts/*', './public/images/the5th-global-logo-white.png'],
  },
  serverExternalPackages: ['pdfkit'],
  async headers() {
    return [
      { source: '/agreement/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, nosnippet' }] },
      { source: '/agreement', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, nosnippet' }] },
      { source: '/admin-crm', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, nosnippet' }, { key: 'Cache-Control', value: 'private, no-store, max-age=0' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          // microphone=(self): the $10K Roadmap Audit intake (/10k-roadmap/reserved)
          // offers voice-to-text answers via the Web Speech API. `self` only
          // lets this origin's own pages request it — never third-party embeds —
          // and the browser still prompts the visitor for consent every time.
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), interest-cohort=(), browsing-topics=()' },
          { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
          // Isolate our browsing context but still allow the Cal.com / Whop
          // checkout popups to talk back to us.
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          // Content-Security-Policy. Deliberately allows https: broadly so the
          // third-party embeds this site depends on (Cal.com, Whop, Wistia,
          // Spotify, Google Fonts, GSAP CDN, analytics) keep working, while it
          // still shuts down the common injection vectors: no plugins/objects,
          // no <base> hijack, no framing by other origins, no mixed (http)
          // content, and no form posts to non-https targets.
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'self'",
              "form-action 'self' https:",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data: https:",
              "style-src 'self' 'unsafe-inline' https:",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
              "connect-src 'self' https: wss:",
              "frame-src 'self' https:",
              "media-src 'self' blob: data: https:",
              "worker-src 'self' blob:",
              "manifest-src 'self'",
              'upgrade-insecure-requests',
            ].join('; '),
          },
        ],
      },
      // Static assets: cache hard in the browser, revalidate in the background.
      { source: '/:all*(svg|jpg|jpeg|png|webp|avif|woff2|ico)', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] },
      { source: '/:file(wide.css|alive.js|voice.js|track.js|personalize.js|carolina.js|testimonials.js|promos.js|story-scroll.js|gravity/track-gravity.js)', headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }] },
      // Never let API responses be cached by the CDN/browser.
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }],
      },
    ]
  },
  async redirects() {
    return [
      // India funnel no longer has a qualification step: landing -> Razorpay payment page -> pick a time -> a few questions -> thank you.
      { source: '/10k-roadmap/india/qualify', destination: 'https://rzp.io/rzp/the5thglobal', permanent: false },
      { source: '/10k-roadmap/india/pay', destination: 'https://rzp.io/rzp/the5thglobal', permanent: false },
      { source: '/10k-coaching', destination: '/fast-forward', permanent: true },
      // The old page for people the Gravity form turned away.
      { source: '/gravity/not-yet', destination: '/gravity/disqualification', permanent: false },
      // One thank-you page for Gravity, Anti-Gravity and Quantum. from=quantum keeps Meta tracking off there.
      { source: '/quantum/thank-you', destination: '/gravity/thank-you?from=quantum', permanent: false },
      // An old video page with an offer that no longer exists.
      { source: '/quantum/watch', destination: '/quantum', permanent: false },
      { source: '/help', destination: '/support', permanent: true },
      { source: '/code-of-ethics', destination: '/ethics', permanent: true },
      { source: '/community', destination: '/collective', permanent: true },
      { source: '/community/:path*', destination: '/collective/:path*', permanent: true },
      // Retired the old free VSL funnel — send any residual traffic to the
      // current /gravity page.
      { source: '/lp/make-10k-month', destination: '/gravity', permanent: true },
      { source: '/lp/make-10k-month/:path*', destination: '/gravity', permanent: true },
      // /10k-roadmap became the free /gravity page. Only the pages for new visitors move; the pages for people
      // who already paid (thank-you, reserved, schedule, questions) and the India pages stay.
      ...['/10k-roadmap', '/10k-roadmap/qualify', '/10k-roadmap/pay', '/10k-roadmap/not-a-fit', '/audit-checkout'].map((source) => ({ source, destination: '/gravity', permanent: true })),
      // /call and /go point to it too.
      { source: '/call', destination: '/gravity', permanent: true },
      { source: '/call/:path*', destination: '/gravity', permanent: true },
      { source: '/go', destination: '/gravity', permanent: true },
      { source: '/go/:path*', destination: '/gravity', permanent: true },
      // Collapse the directly-reachable static-file URLs onto their clean
      // paths so Google never indexes both /about and /about/index.html.
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/10k-roadmap/india2/index.html', destination: '/10k-roadmap/india2', permanent: true },
      ...MARKETING_PAGES.map((p) => ({
        source: `/${p}/index.html`,
        destination: `/${p}`,
        permanent: true,
      })),
    ];
  },
  async rewrites() {
    return [
      { source: '/', destination: '/index.html' },
      ...MARKETING_PAGES.map((p) => ({ source: `/${p}`, destination: `/${p}/index.html` })),
      // India funnel v2 (static HTML landing). Same Razorpay link and post-payment steps as /india.
      { source: '/10k-roadmap/india2', destination: '/10k-roadmap/india2/index.html' },
      // Marketing HTML references assets as /public/... — map those to the public root.
      { source: '/public/:path*', destination: '/:path*' },
    ];
  },
};

export default nextConfig;
