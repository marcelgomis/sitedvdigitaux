import type { NextConfig } from "next";
import { parseEnv } from "./src/lib/env";

const { SUPABASE_URL } = parseEnv(process.env);
const isLocalSupabase =
  SUPABASE_URL !== undefined &&
  ["127.0.0.1", "localhost"].includes(new URL(SUPABASE_URL).hostname);

const supabaseOrigin = SUPABASE_URL ? new URL(SUPABASE_URL).origin : "";
const isDev = process.env.NODE_ENV === "development";

/*
 * Rien ne se charge depuis un autre site, sauf les fichiers de notre base.
 * « unsafe-inline » reste nécessaire : Next.js place des scripts dans des pages
 * gardées en cache, où un code unique par visite est impossible.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}`,
  `connect-src 'self' ${supabaseOrigin}`,
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
]
  .map((rule) => rule.trim())
  .join("; ");

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy,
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
  // Un second dossier permet aux tests de construire le site avec d'autres
  // réglages, sans toucher au premier.
  distDir: process.env.NEXT_DIST_DIR || ".next",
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
