import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Ce garde-fou de Next.js refuse de se charger hors du serveur Next.
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    // jsdom est lent : seuls les tests de composants le demandent.
    environment: "node",
    include: ["tests/{unit,db}/**/*.test.{ts,tsx}"],
  },
});
