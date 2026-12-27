import { z } from "zod";
import { MAX_ITEMS } from "@/lib/panier/limits";

export const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Cette adresse est trop longue.")
  .pipe(z.email("Indiquez une adresse e-mail valide."));

export const phoneField = z
  .string()
  .transform((value) => value.replace(/[\s.()-]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^\+?\d{8,15}$/, "Indiquez un numéro de téléphone valide."),
  );

/** Règles communes au formulaire de paiement et au serveur. */
export const checkoutSchema = z.object({
  email: emailField,
  phone: phoneField,
  method: z.enum(["wave", "orange-money", "carte"], {
    error: "Choisissez un moyen de paiement.",
  }),
  slugs: z
    .array(z.string().regex(/^[a-z0-9-]{1,60}$/))
    .min(1, "Votre panier est vide.")
    .max(MAX_ITEMS, "Votre panier contient trop de produits."),
  /** Total affiché au client : s'il a changé entre-temps, on le prévient. */
  expectedTotal: z.coerce.number().int().nonnegative(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
