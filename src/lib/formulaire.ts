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
export const NOT_SENT =
  "L’envoi n’a pas abouti. Vérifiez votre connexion, puis réessayez. Si cela continue, actualisez la page.";
export const TOO_MANY = "Trop d’essais. Attendez un peu avant de recommencer.";

export const invalid = (
  error: z.ZodError,
  values?: FormState["values"],
): FormState => ({
  values,
  error: "Vérifiez les champs signalés.",
  fieldErrors: z.flattenError(error).fieldErrors as FormState["fieldErrors"],
});

const passwords = ["password", "confirmation"];

/** Saisie à remettre dans un formulaire, sans mot de passe ni champ interne. */
export const typedValues = (formData: FormData): Record<string, string> =>
  Object.fromEntries(
    [...formData].filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" &&
        !entry[0].startsWith("$") &&
        !passwords.includes(entry[0]),
    ),
  );

export const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");
