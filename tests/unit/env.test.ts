import { describe, expect, it } from "vitest";
import { parseEnv } from "@/lib/env";

describe("parseEnv", () => {
  it("utilise l'adresse locale par défaut", () => {
    const expected = "http://localhost:3000";
    expect(parseEnv({}).NEXT_PUBLIC_SITE_URL).toBe(expected);
    expect(parseEnv({ NEXT_PUBLIC_SITE_URL: "" }).NEXT_PUBLIC_SITE_URL).toBe(
      expected,
    );
  });

  it("exige https en production", () => {
    expect(() => parseEnv({ VERCEL_ENV: "production" })).toThrow(/https/);
    expect(() =>
      parseEnv({
        VERCEL_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "https://exemple.sn",
      }),
    ).not.toThrow();
  });

  it("refuse le faux paiement en production", () => {
    expect(() =>
      parseEnv({
        VERCEL_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "https://exemple.sn",
        PAYMENT_PROVIDER: "simulation",
      }),
    ).toThrow(/PAYMENT_PROVIDER/);
  });

  it("nomme la variable fautive sans afficher sa valeur", () => {
    const parse = () => parseEnv({ NEXT_PUBLIC_SITE_URL: "valeur-secrete" });
    expect(parse).toThrow(/NEXT_PUBLIC_SITE_URL/);
    expect(parse).not.toThrow(/valeur-secrete/);
  });
});
