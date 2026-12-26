import { z } from "zod";

const schema = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
    NODE_ENV: z.string().optional(),
    /** « simulation » : faux paiement, pour le développement et les tests. */
    PAYMENT_PROVIDER: z.enum(["simulation"]).optional(),
    VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
  })
  .refine(
    (env) =>
      env.VERCEL_ENV !== "production" ||
      env.NEXT_PUBLIC_SITE_URL.startsWith("https://"),
    {
      path: ["NEXT_PUBLIC_SITE_URL"],
      message: "doit être une adresse https en production",
    },
  )
  .refine(
    (env) =>
      env.VERCEL_ENV !== "production" || env.PAYMENT_PROVIDER !== "simulation",
    {
      path: ["PAYMENT_PROVIDER"],
      message: "le faux paiement est interdit en production",
    },
  );

export type Env = z.infer<typeof schema>;

/** Arrête le démarrage avec un message clair, sans jamais afficher les valeurs. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  // Une variable laissée vide dans .env compte comme absente.
  const filled = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== ""),
  );
  const result = schema.safeParse(filled);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join(".")} : ${issue.message}`)
      .join("\n");
    throw new Error(`Variables d'environnement invalides :\n${details}`);
  }
  return result.data;
}
