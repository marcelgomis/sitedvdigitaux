import { z } from "zod";
import { emailField, phoneField } from "./commande";

const nameField = z
  .string()
  .trim()
  .min(1, "Indiquez votre nom.")
  .max(80, "Ce nom est trop long.");

export const signInSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, "Indiquez votre mot de passe.")
    .max(200, "Ce mot de passe est trop long."),
});

export const resetSchema = z.object({ email: emailField });

const newPassword = {
  // Supabase ne garde que les 72 premiers octets : on refuse au-delà.
  password: z
    .string()
    .min(10, "Choisissez au moins 10 caractères.")
    .refine((value) => new TextEncoder().encode(value).length <= 72, {
      message: "Ce mot de passe est trop long.",
    }),
  confirmation: z.string(),
};
const isSame = (value: { password: string; confirmation: string }) =>
  value.password === value.confirmation;
const notSame = {
  path: ["confirmation"],
  message: "Les deux mots de passe sont différents.",
};

export const passwordSchema = z.object(newPassword).refine(isSame, notSame);

export const signUpSchema = z
  .object({ name: nameField, email: emailField, ...newPassword })
  .refine(isSame, notSame);

export const linkSchema = z.object({
  token: z.string().regex(/^[\w-]{20,200}$/),
});

export const profileSchema = z.object({
  name: nameField,
  phone: z.union([z.literal(""), phoneField]),
});
