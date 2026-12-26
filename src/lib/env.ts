import { z } from "zod";

const supabaseKeys = [
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
] as const;

const schema = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
    NODE_ENV: z.string().optional(),
    /** « simulation » : faux paiement, pour le développement et les tests. */
    PAYMENT_PROVIDER: z.enum(["simulation"]).optional(),
    SUPABASE_URL: z.url().optional(),
    /** Droits d'un visiteur. */
    SUPABASE_PUBLISHABLE_KEY: z
      .string()
      .startsWith("sb_publishable_")
      .optional(),
    /** Contourne les règles d'accès : ne doit jamais quitter le serveur. */
    SUPABASE_SECRET_KEY: z.string().startsWith("sb_secret_").optional(),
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
  )
  .superRefine((env, context) => {
    const missing = supabaseKeys.filter((key) => !env[key]);
    const isUnused = missing.length === supabaseKeys.length;
    // Sans Supabase, le site afficherait des produits fictifs.
    if (isUnused && env.VERCEL_ENV !== "production") return;
    for (const key of missing) {
      context.addIssue({
        code: "custom",
        path: [key],
        message: "manque : les trois valeurs Supabase vont ensemble",
      });
    }
  });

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

/** Accès à Supabase, ou undefined pour travailler avec les données locales. */
export function getSupabaseConfig(
  source: Record<string, string | undefined> = process.env,
) {
  const env = parseEnv(source);
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publishableKey } = env;
  const secretKey = env.SUPABASE_SECRET_KEY;
  if (!url || !publishableKey || !secretKey) return undefined;
  return { url, publishableKey, secretKey };
}
