"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { messages } from "@/lib/email/messages";
import { getSupabaseConfig, parseEnv } from "@/lib/env";
import { allowAttempt } from "@/lib/securite/limites";
import { type Client, createServerClient } from "@/lib/supabase/clients";
import {
  linkSchema,
  passwordSchema,
  profileSchema,
  resetSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/compte";
import { safeNext } from "./paths";
import {
  clearMarker,
  getSessionClient,
  hasRecentLink,
  requireUser,
  setMarker,
} from "./session";

export type FormState = {
  error?: string;
  /** Message de réussite. */
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Saisie rendue au formulaire. Jamais un mot de passe. */
  values?: Record<string, string>;
};

const UNAVAILABLE =
  "Le service est indisponible pour le moment. Réessayez dans quelques minutes.";
const NO_ACCOUNTS =
  "Les comptes ne sont pas disponibles sur cette version du site.";
const TOO_MANY = "Trop d’essais. Attendez un peu avant de recommencer.";
const EXPIRED =
  "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau avec « Mot de passe oublié ».";

const invalid = (error: z.ZodError, values?: FormState["values"]) => ({
  values,
  error: "Vérifiez les champs signalés.",
  fieldErrors: z.flattenError(error).fieldErrors as FormState["fieldErrors"],
});

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");

/** Journalise la cause et n'affiche au visiteur qu'un message général. */
function unavailable(error: unknown, values?: FormState["values"]): FormState {
  console.error("Compte : opération impossible", error);
  return { error: UNAVAILABLE, values };
}

/** Client avec la clé secrète, seul autorisé à créer des liens. */
function getAdminClient(): Client | undefined {
  const config = getSupabaseConfig();
  return config && createServerClient(config.url, config.secretKey);
}

async function finishSignIn(client: Client, userId: string) {
  await setMarker(userId);
  const { error } = await client.rpc("claim_orders");
  // Le client est connecté quand même : on réessaiera la prochaine fois.
  if (error) console.error("Achats non rattachés", error);
}

export async function signIn(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = signInSchema.safeParse({
    ...values,
    password: text(formData, "password"),
  });
  if (!parsed.success) return invalid(parsed.error, values);

  try {
    const client = await getSessionClient();
    if (!client) return { error: NO_ACCOUNTS, values };
    if (!(await allowAttempt("connexion", parsed.data.email))) {
      return { error: TOO_MANY, values };
    }
    const { data, error } = await client.auth.signInWithPassword(parsed.data);
    if (error?.code === "invalid_credentials") {
      return { error: "E-mail ou mot de passe incorrect.", values };
    }
    if (error?.code === "over_request_rate_limit") {
      return { error: TOO_MANY, values };
    }
    if (error) return unavailable(error, values);
    await finishSignIn(client, data.user.id);
  } catch (error) {
    return unavailable(error, values);
  }
  redirect(safeNext(formData.get("suite")));
}

type LinkType = z.infer<typeof linkSchema>["type"];

function confirmUrl(token: string, type: LinkType) {
  const { NEXT_PUBLIC_SITE_URL } = parseEnv(process.env);
  const url = new URL("/auth/confirm", NEXT_PUBLIC_SITE_URL);
  url.search = new URLSearchParams({ token, type }).toString();
  return url.href;
}

/** Lien pour choisir un mot de passe, ou undefined si le compte n'existe pas. */
async function createResetLink(admin: Client, email: string) {
  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
  });
  if (error?.code === "user_not_found") return undefined;
  if (error) throw error;
  return confirmUrl(data.properties.hashed_token, "recovery");
}

/**
 * Le mot de passe est choisi après la confirmation de l'adresse. Sinon,
 * quelqu'un pourrait préparer un compte avec l'e-mail d'un autre et en
 * connaître le mot de passe. La réponse est la même si le compte existe déjà.
 */
export async function signUp(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = {
    name: text(formData, "name"),
    email: text(formData, "email"),
  };
  const parsed = signUpSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { name, email } = parsed.data;

  try {
    const admin = getAdminClient();
    if (!admin) return { error: NO_ACCOUNTS, values };
    if (!(await allowAttempt("email", email))) {
      return { error: TOO_MANY, values };
    }
    const { data, error } = await admin.auth.admin.generateLink({
      type: "signup",
      email,
      password: randomBytes(32).toString("base64url"),
      options: { data: { name } },
    });
    if (error?.code === "email_exists") {
      const link = await createResetLink(admin, email);
      if (link) await sendEmail(email, messages.compteExistant(link));
    } else if (error) {
      return unavailable(error, values);
    } else {
      const link = confirmUrl(data.properties.hashed_token, "signup");
      await sendEmail(email, messages.confirmation(link));
    }
  } catch (error) {
    return unavailable(error, values);
  }
  return {
    success: `Consultez vos e-mails : un message vient d’être envoyé à ${email}. Pensez à regarder dans les indésirables.`,
  };
}

export async function requestPasswordReset(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = resetSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { email } = parsed.data;

  try {
    const admin = getAdminClient();
    if (!admin) return { error: NO_ACCOUNTS, values };
    if (!(await allowAttempt("email", email))) {
      return { error: TOO_MANY, values };
    }
    // Après la réponse : sa durée ne révèle pas si le compte existe.
    after(async () => {
      try {
        const link = await createResetLink(admin, email);
        if (link) await sendEmail(email, messages.motDePasse(link));
      } catch (error) {
        console.error("Lien de mot de passe non envoyé", error);
      }
    });
  } catch (error) {
    return unavailable(error, values);
  }
  return {
    success: `Si un compte existe avec ${email}, un lien arrive dans quelques minutes. Pensez à regarder dans les indésirables.`,
  };
}

/**
 * Le lien ne sert qu'au clic sur le bouton : les messageries qui ouvrent les
 * liens pour les analyser ne le consomment pas.
 */
export async function confirmLink(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = linkSchema.safeParse({
    token: text(formData, "token"),
    type: text(formData, "type"),
  });
  if (!parsed.success) return { error: EXPIRED };

  try {
    const client = await getSessionClient();
    if (!client) return { error: NO_ACCOUNTS };
    if (!(await allowAttempt("lien"))) return { error: TOO_MANY };
    const { data, error } = await client.auth.verifyOtp({
      token_hash: parsed.data.token,
      type: parsed.data.type,
    });
    if (error?.code === "otp_expired") return { error: EXPIRED };
    if (error || !data.user) return unavailable(error);
    await finishSignIn(client, data.user.id);
  } catch (error) {
    return unavailable(error);
  }
  redirect("/nouveau-mot-de-passe");
}

export async function setPassword(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = passwordSchema.safeParse({
    password: text(formData, "password"),
    confirmation: text(formData, "confirmation"),
  });
  if (!parsed.success) return invalid(parsed.error);

  try {
    const client = await getSessionClient();
    if (!client) return { error: NO_ACCOUNTS };
    if (!(await hasRecentLink(client))) return { error: EXPIRED };
    const { error } = await client.auth.updateUser({
      password: parsed.data.password,
    });
    if (error?.code === "weak_password") {
      return { error: "Ce mot de passe est trop facile à deviner." };
    }
    // « same_password » : c'est déjà le bon, il n'y a rien à corriger.
    if (error && error.code !== "same_password") return unavailable(error);
    // Si quelqu'un d'autre était connecté à ce compte, il ne l'est plus.
    const others = await client.auth.signOut({ scope: "others" });
    if (others.error) return unavailable(others.error);
  } catch (error) {
    return unavailable(error);
  }
  redirect("/compte");
}

export async function signOut() {
  const client = await getSessionClient();
  const result = await client?.auth.signOut({ scope: "local" });
  if (result?.error) console.error("Déconnexion incomplète", result.error);
  await clearMarker();
  redirect("/connexion");
}

export async function updateProfile(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = {
    name: text(formData, "name"),
    phone: text(formData, "phone"),
  };
  const { client, id } = await requireUser("/compte/parametres");
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { error } = await client
    .from("profiles")
    .update(parsed.data)
    .eq("user_id", id);
  if (error) return unavailable(error, values);
  refresh();
  return { success: "Vos informations sont enregistrées.", values };
}
