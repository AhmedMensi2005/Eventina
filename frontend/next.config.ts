import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,

  // Docker Desktop on Windows does not always forward filesystem events from
  // bind-mounted folders (and OneDrive can delay them). Polling keeps the dev
  // server responsive to code changes without rebuilding the container.
  watchOptions: {
    pollIntervalMs: 1000,
  },
  logging: {
    incomingRequests: { ignore: [/^\/ticket\//, /^\/api\/(?:backend\/api\/)?tickets\//, /^\/login(?:\?|$)/] },
  },

  async redirects() {
    return [{ source: "/teams", destination: "/admin/team", permanent: false }];
  },

  async headers() {
    return [
      {
        source: "/ticket/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, max-age=0, must-revalidate",
          },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive, nosnippet, noimageindex",
          },
        ],
      },
    ];
  },

  async rewrites() {
    return [
      {
        source: "/api/backend/:path*",
        destination: `${process.env.BACKEND_URL || "http://localhost:8080"}/:path*`,
      },
      {
        source: "/api/:path*",
        destination: "http://localhost:8080/:path*",
      },
    ];
  },
};

export default nextConfig;
