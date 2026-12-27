import { z } from "zod";

/** État rendu par une action de formulaire. */
export type FormState = {
  error?: string;
  /** Message de réussite. */
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Saisie rendue au formulaire. Jamais un mot de passe. */
  values?: Record<string, string>;
};

export const UNAVAILABLE =
  "Le service est indisponible pour le moment. Réessayez dans quelques minutes.";
export const TOO_MANY = "Trop d’essais. Attendez un peu avant de recommencer.";

export const invalid = (
  error: z.ZodError,
  values?: FormState["values"],
): FormState => ({
  values,
  error: "Vérifiez les champs signalés.",
  fieldErrors: z.flattenError(error).fieldErrors as FormState["fieldErrors"],
});

export const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");
