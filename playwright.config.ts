import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { cronSecret, masterKey } from "./tests/e2e/paydunya/cles";

// Les tests de compte créent et suppriment leurs clients avec ces clés.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const isCI = Boolean(process.env.CI);
const port = 3100;
// En local, on utilise Edge, déjà présent sur Windows. La CI utilise Chromium.
const channel = isCI ? undefined : "msedge";

/** Site construit, démarré à part pour les tests. */
const site = (port: number, env: Record<string, string>) => ({
  command: `npm run start -- --port ${port}`,
  url: `http://localhost:${port}`,
  env: {
    NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
    // Vides : aucun vrai e-mail ne part, ils sont écrits dans .emails.
    RESEND_API_KEY: "",
    EMAIL_FROM: "",
    ...env,
  },
  reuseExistingServer: false,
});

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // Au-delà de 2 navigateurs, une machine de 8 Go sature et fausse les tests.
  workers: 2,
  // Les parcours complets et les contrôles de largeur visitent beaucoup de pages.
  timeout: 60_000,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}`, trace: "on-first-retry" },
  projects: [
    {
      name: "mobile",
      use: {
        ...devices["Pixel 7"],
        viewport: { width: 390, height: 844 },
        channel,
      },
    },
    { name: "ordinateur", use: { ...devices["Desktop Chrome"], channel } },
  ],
  webServer: [
    site(port, { PAYMENT_PROVIDER: "simulation" }),
    {
      command: "node tests/e2e/paydunya/serveur.mjs",
      url: "http://localhost:3102",
      reuseExistingServer: false,
    },
    // Le vrai code de paiement, relié à un faux PayDunya.
    site(3101, {
      PAYMENT_PROVIDER: "paydunya",
      PAYDUNYA_MODE: "test",
      PAYDUNYA_MASTER_KEY: masterKey,
      PAYDUNYA_PRIVATE_KEY: "test_faux",
      PAYDUNYA_TOKEN: "faux",
      CRON_SECRET: cronSecret,
      NODE_OPTIONS: "--import ./tests/e2e/paydunya/redirection.mjs",
    }),
    // Paiement convenu sur WhatsApp, avec un faux numéro. Les textes sont fixés
    // à la construction : ce site a donc la sienne, comme sur Vercel.
    {
      ...site(3103, {
        PAYMENT_PROVIDER: "whatsapp",
        SELLER_WHATSAPP: "+221770000000",
        NEXT_DIST_DIR: ".next-whatsapp",
      }),
      command: "npm run build && npm run start -- --port 3103",
      timeout: 180_000,
    },
  ],
});
