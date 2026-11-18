import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Slim production image for Docker (copies .next/standalone).
  output: "standalone",
  // Ecommerce pages rely on request-time auth, cart, and admin data.
  cacheComponents: false,
  // Allow phone / LAN testing — without this, React clicks die on http://192.168.x.x:3000
  allowedDevOrigins: [
    "192.168.10.246",
    "192.168.*.*",
    "10.*.*.*",
    "172.*.*.*",
  ],
  images: {
    remotePatterns: [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      {
        source: "/efootball-coins-bd",
        destination: "/efootball",
        permanent: true,
      },
      {
        source: "/efootball-coin-price-bd",
        destination: "/efootball/price",
        permanent: true,
      },
      {
        source: "/efootball-coins/:platform",
        destination: "/efootball?platform=:platform",
        permanent: true,
      },
    ];
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    // Pragmatic CSP for Next.js App Router (no nonce pipeline yet).
    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      // Allow remote product art (admin may paste CDN URLs like efimg.com).
      "img-src 'self' data: blob: https: http:",
      "font-src 'self' data:",
      // Next.js / Auth.js need inline + eval in some builds; tighten later with nonces.
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "connect-src 'self'",
      "worker-src 'self' blob:",
      ...(isProd ? ["upgrade-insecure-requests"] : []),
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          { key: "Content-Security-Policy", value: csp },
          ...(isProd
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
              ]
            : []),
        ],
      },
      {
        source: "/uploads/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Content-Disposition", value: "inline" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; sandbox",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
