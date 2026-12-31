"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { forgetOrder } from "@/lib/commandes";
import { sendEmail } from "@/lib/email";
import { messages } from "@/lib/email/messages";
import { getSupabaseConfig, parseEnv } from "@/lib/env";
import {
  type FormState,
  invalid,
  text,
  TOO_MANY,
  UNAVAILABLE,
} from "@/lib/formulaire";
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
import { safeNext, withNext } from "./paths";
import {
  clearMarker,
  getSessionClient,
  hasRecentLink,
  requireUser,
  setMarker,
} from "./session";

const NO_ACCOUNTS =
  "Les comptes ne sont pas disponibles sur cette version du site.";
const EXPIRED =
  "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau avec « Mot de passe oublié ».";
const ALREADY_REGISTERED =
  "Un compte existe déjà avec cette adresse. Touchez « Se connecter ».";
const TOO_WEAK = "Ce mot de passe est trop facile à deviner.";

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
    await setMarker(data.user.id);
  } catch (error) {
    return unavailable(error, values);
  }
  redirect(safeNext(formData.get("suite")));
}

/** `next` voyage dans le lien : l'e-mail peut s'ouvrir dans un autre navigateur. */
function confirmUrl(token: string, next: string) {
  const { NEXT_PUBLIC_SITE_URL } = parseEnv(process.env);
  const url = new URL(withNext("/auth/confirm", next), NEXT_PUBLIC_SITE_URL);
  url.searchParams.set("token", token);
  return url.href;
}

/** Lien pour choisir un mot de passe, ou undefined si le compte n'existe pas. */
async function createResetLink(admin: Client, email: string, next: string) {
  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
  });
  if (error?.code === "user_not_found") return undefined;
  if (error) throw error;
  return confirmUrl(data.properties.hashed_token, next);
}

/**
 * Le client est connecté aussitôt, pour finir sa commande. Son adresse n'est
 * donc pas vérifiée : elle ne doit donner accès à rien d'autre. Son vrai
 * propriétaire peut toujours reprendre le compte avec « Mot de passe oublié ».
 */
export async function signUp(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = {
    name: text(formData, "name"),
    email: text(formData, "email"),
  };
  const parsed = signUpSchema.safeParse({
    ...values,
    password: text(formData, "password"),
    confirmation: text(formData, "confirmation"),
  });
  if (!parsed.success) return invalid(parsed.error, values);
  const { name, email, password } = parsed.data;

  try {
    const admin = getAdminClient();
    const client = await getSessionClient();
    if (!admin || !client) return { error: NO_ACCOUNTS, values };
    if (!(await allowAttempt("inscription", email))) {
      return { error: TOO_MANY, values };
    }
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      // Sans cela, Supabase refuse la connexion.
      email_confirm: true,
      user_metadata: { name },
    });
    if (error?.code === "email_exists") {
      return { error: ALREADY_REGISTERED, values };
    }
    if (error?.code === "weak_password") return { error: TOO_WEAK, values };
    if (error) return unavailable(error, values);

    const session = await client.auth.signInWithPassword({ email, password });
    if (session.error) return unavailable(session.error, values);
    await setMarker(session.data.user.id);
    // Après la réponse : un e-mail non envoyé ne bloque pas l'achat.
    after(async () => {
      try {
        const { NEXT_PUBLIC_SITE_URL } = parseEnv(process.env);
        const link = new URL("/compte/achats", NEXT_PUBLIC_SITE_URL).href;
        await sendEmail(email, messages.bienvenue(link));
      } catch (error) {
        console.error("E-mail de bienvenue non envoyé", error);
      }
    });
  } catch (error) {
    return unavailable(error, values);
  }
  redirect(safeNext(formData.get("suite")));
}

export async function requestPasswordReset(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = { email: text(formData, "email") };
  const parsed = resetSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { email } = parsed.data;
  const next = safeNext(formData.get("suite"));

  try {
    const admin = getAdminClient();
    if (!admin) return { error: NO_ACCOUNTS, values };
    if (!(await allowAttempt("email", email))) {
      return { error: TOO_MANY, values };
    }
    // Après la réponse : sa durée ne révèle pas si le compte existe.
    after(async () => {
      try {
        const link = await createResetLink(admin, email, next);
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
  const parsed = linkSchema.safeParse({ token: text(formData, "token") });
  if (!parsed.success) return { error: EXPIRED };

  try {
    const client = await getSessionClient();
    if (!client) return { error: NO_ACCOUNTS };
    if (!(await allowAttempt("lien"))) return { error: TOO_MANY };
    const { data, error } = await client.auth.verifyOtp({
      token_hash: parsed.data.token,
      type: "recovery",
    });
    if (error?.code === "otp_expired") return { error: EXPIRED };
    if (error || !data.user) return unavailable(error);
    await setMarker(data.user.id);
  } catch (error) {
    return unavailable(error);
  }
  redirect(withNext("/nouveau-mot-de-passe", safeNext(formData.get("suite"))));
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
      return { error: TOO_WEAK };
    }
    // « same_password » : c'est déjà le bon, il n'y a rien à corriger.
    if (error && error.code !== "same_password") return unavailable(error);
    // Si quelqu'un d'autre était connecté à ce compte, il ne l'est plus.
    const others = await client.auth.signOut({ scope: "others" });
    if (others.error) return unavailable(others.error);
  } catch (error) {
    return unavailable(error);
  }
  redirect(safeNext(formData.get("suite")));
}

export async function signOut() {
  const client = await getSessionClient();
  const result = await client?.auth.signOut({ scope: "local" });
  if (result?.error) console.error("Déconnexion incomplète", result.error);
  await clearMarker();
  await forgetOrder();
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
