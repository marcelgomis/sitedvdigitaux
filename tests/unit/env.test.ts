import { describe, expect, it } from "vitest";
import { getSupabaseConfig, parseEnv } from "@/lib/env";

const supabase = {
  SUPABASE_URL: "https://exemple.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
};
const email = {
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "Boutique <bonjour@exemple.sn>",
};
const production = {
  VERCEL_ENV: "production",
  NEXT_PUBLIC_SITE_URL: "https://exemple.sn",
};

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
      parseEnv({ ...production, ...supabase, ...email }),
    ).not.toThrow();
  });

  it("refuse le faux paiement en production", () => {
    expect(() =>
      parseEnv({
        ...production,
        ...supabase,
        PAYMENT_PROVIDER: "simulation",
      }),
    ).toThrow(/PAYMENT_PROVIDER/);
  });

  it("exige Supabase en production, au complet partout ailleurs", () => {
    expect(() => parseEnv(production)).toThrow(/SUPABASE_URL/);
    expect(getSupabaseConfig({})).toBeUndefined();
    expect(getSupabaseConfig(supabase)?.url).toBe(supabase.SUPABASE_URL);
    expect(() => parseEnv({ ...supabase, SUPABASE_SECRET_KEY: "" })).toThrow(
      /SUPABASE_SECRET_KEY/,
    );
  });

  it("exige l'envoi d'e-mails en production, au complet partout", () => {
    expect(() => parseEnv({ ...production, ...supabase })).toThrow(
      /RESEND_API_KEY/,
    );
    expect(() => parseEnv({ RESEND_API_KEY: "re_test" })).toThrow(/EMAIL_FROM/);
    expect(() => parseEnv(email)).not.toThrow();
  });

  it("refuse deux clés Supabase inversées", () => {
    expect(() =>
      parseEnv({
        ...supabase,
        SUPABASE_PUBLISHABLE_KEY: supabase.SUPABASE_SECRET_KEY,
      }),
    ).toThrow(/SUPABASE_PUBLISHABLE_KEY/);
  });

  it("nomme la variable fautive sans afficher sa valeur", () => {
    const parse = () => parseEnv({ NEXT_PUBLIC_SITE_URL: "valeur-secrete" });
    expect(parse).toThrow(/NEXT_PUBLIC_SITE_URL/);
    expect(parse).not.toThrow(/valeur-secrete/);
  });
});
