import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Les tests de compte créent et suppriment leurs clients avec ces clés.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const isCI = Boolean(process.env.CI);
const port = 3100;
// En local, on utilise Edge, déjà présent sur Windows. La CI utilise Chromium.
const channel = isCI ? undefined : "msedge";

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
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: `http://localhost:${port}`,
    env: {
      NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
      PAYMENT_PROVIDER: "simulation",
      // Vides : aucun vrai e-mail ne part, ils sont écrits dans .emails.
      RESEND_API_KEY: "",
      EMAIL_FROM: "",
    },
    reuseExistingServer: false,
  },
});
