import { z } from "zod";

const supabaseKeys = [
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
] as const;

const paydunyaKeys = [
  "PAYDUNYA_MODE",
  "PAYDUNYA_MASTER_KEY",
  "PAYDUNYA_PRIVATE_KEY",
  "PAYDUNYA_TOKEN",
] as const;

/** Informations que le vendeur doit donner (décret 2008-718, article 8). */
const sellerKeys = [
  "SELLER_NAME",
  "SELLER_ADDRESS",
  "SELLER_EMAIL",
  "SELLER_PHONE",
] as const;

const schema = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
    NODE_ENV: z.string().optional(),
    /**
     * « simulation » : faux paiement, pour le développement et les tests.
     * « whatsapp » : le vendeur reçoit l'argent et confirme à la main.
     */
    PAYMENT_PROVIDER: z.enum(["simulation", "whatsapp", "paydunya"]).optional(),
    /** « test » : environnement de test PayDunya, sans argent réel. */
    PAYDUNYA_MODE: z.enum(["test", "live"]).optional(),
    PAYDUNYA_MASTER_KEY: z.string().optional(),
    PAYDUNYA_PRIVATE_KEY: z.string().optional(),
    PAYDUNYA_TOKEN: z.string().optional(),
    /** Protège la tâche de rapprochement des paiements. */
    CRON_SECRET: z.string().min(32, "au moins 32 caractères").optional(),
    /** Reçoit les alertes : paiement dont le montant ne correspond pas. */
    ALERT_EMAIL: z.email().optional(),
    /** E-mails. Sans clé, ils sont écrits dans le dossier .emails, en local. */
    RESEND_API_KEY: z.string().startsWith("re_").optional(),
    /** Expéditeur, par exemple « ZENTROsn <bonjour@votre-domaine.sn> ». */
    EMAIL_FROM: z.string().includes("@").optional(),
    SUPABASE_URL: z.url().optional(),
    /** Droits d'un visiteur. */
    SUPABASE_PUBLISHABLE_KEY: z
      .string()
      .startsWith("sb_publishable_")
      .optional(),
    /** Contourne les règles d'accès : ne doit jamais quitter le serveur. */
    SUPABASE_SECRET_KEY: z.string().startsWith("sb_secret_").optional(),
    /** « true » à l'ouverture : les moteurs de recherche peuvent référencer. */
    SITE_INDEXABLE: z.enum(["true", "false"]).optional(),
    /** Identité du vendeur, affichée dans les pages légales et le contact. */
    SELLER_NAME: z.string().optional(),
    SELLER_ADDRESS: z.string().optional(),
    SELLER_EMAIL: z.email().optional(),
    SELLER_PHONE: z.string().optional(),
    /** Numéro WhatsApp avec l'indicatif du pays, par exemple +221770000000. */
    SELLER_WHATSAPP: z
      .string()
      .regex(/^\+\d{8,15}$/, "au format +221770000000")
      .optional(),
    SELLER_NINEA: z.string().optional(),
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
    if (!env.RESEND_API_KEY !== !env.EMAIL_FROM) {
      context.addIssue({
        code: "custom",
        path: [env.RESEND_API_KEY ? "EMAIL_FROM" : "RESEND_API_KEY"],
        message: "manque : la clé Resend et l'expéditeur vont ensemble",
      });
    }
    if (env.VERCEL_ENV === "production" && !env.RESEND_API_KEY) {
      context.addIssue({
        code: "custom",
        path: ["RESEND_API_KEY"],
        message: "obligatoire en production",
      });
    }
  })
  .superRefine((env, context) => {
    if (env.PAYMENT_PROVIDER !== "paydunya") return;
    const refuse = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    for (const key of paydunyaKeys) {
      if (!env[key]) refuse(key, "manque : obligatoire avec PayDunya");
    }
    const isTestKey = env.PAYDUNYA_PRIVATE_KEY?.startsWith("test_");
    if (isTestKey !== undefined && isTestKey !== (env.PAYDUNYA_MODE === "test"))
      refuse("PAYDUNYA_PRIVATE_KEY", "ne correspond pas à PAYDUNYA_MODE");
    if (env.VERCEL_ENV !== "production") return;
    // En mode test, n'importe qui obtiendrait les fichiers sans payer.
    if (env.PAYDUNYA_MODE === "test") {
      refuse("PAYDUNYA_MODE", "le mode test est interdit en production");
    }
    if (!env.CRON_SECRET) refuse("CRON_SECRET", "obligatoire en production");
  })
  .superRefine((env, context) => {
    if (env.PAYMENT_PROVIDER !== "whatsapp") return;
    const refuse = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    if (!env.SELLER_WHATSAPP) {
      refuse("SELLER_WHATSAPP", "manque : obligatoire pour payer par WhatsApp");
    }
    if (env.VERCEL_ENV === "production" && !env.CRON_SECRET) {
      refuse("CRON_SECRET", "obligatoire en production");
    }
  })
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
  })
  .superRefine((env, context) => {
    if (env.VERCEL_ENV !== "production") return;
    for (const key of sellerKeys) {
      if (env[key]) continue;
      context.addIssue({
        code: "custom",
        path: [key],
        message: "obligatoire en production : identité du vendeur",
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
  // Version d'essai sur Vercel : son adresse dépend de la branche.
  if (filled.VERCEL_ENV === "preview" && filled.VERCEL_BRANCH_URL) {
    filled.NEXT_PUBLIC_SITE_URL ??= `https://${filled.VERCEL_BRANCH_URL}`;
  }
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
