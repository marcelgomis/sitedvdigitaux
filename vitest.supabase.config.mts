import { existsSync } from "node:fs";
import { defineConfig } from "vitest/config";
import base from "./vitest.config.mts";

// Les variables déjà présentes, comme dans la CI, gardent la priorité.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

/** Tests contre un vrai Supabase : npm run test:supabase. */
export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: ["tests/supabase/**/*.test.ts"],
    testTimeout: 20_000,
  },
});
