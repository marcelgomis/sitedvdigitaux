import type { NextConfig } from "next";
import { parseEnv } from "./src/lib/env";

const { SUPABASE_URL } = parseEnv(process.env);
const isLocalSupabase =
  SUPABASE_URL !== undefined &&
  ["127.0.0.1", "localhost"].includes(new URL(SUPABASE_URL).hostname);

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // Seules les couvertures publiques de notre base sont acceptées.
    remotePatterns: SUPABASE_URL
      ? [new URL("/storage/v1/object/public/couvertures/**", SUPABASE_URL)]
      : [],
    dangerouslyAllowLocalIP: isLocalSupabase,
  },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
