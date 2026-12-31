import { randomBytes } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;

/** Sans Supabase, le site n'a pas de comptes : ces tests sont ignorés. */
export const canUseAccounts = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);

export type Account = { email: string; password: string };

const admin = () =>
  createClient(SUPABASE_URL!, SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

export const newEmail = () =>
  `e2e-${randomBytes(6).toString("hex")}@example.com`;
export const newPassword = () => randomBytes(12).toString("base64url");

/** Compte déjà confirmé. */
export async function createAccount(): Promise<Account> {
  const account = { email: newEmail(), password: newPassword() };
  const { error } = await admin().auth.admin.createUser({
    ...account,
    email_confirm: true,
    user_metadata: { name: "Awa" },
  });
  if (error) throw error;
  return account;
}

export async function removeAccounts(...accounts: { email: string }[]) {
  const { auth } = admin();
  const { data, error } = await auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const emails = accounts.map(({ email }) => email);
  for (const user of data.users) {
    if (user.email && emails.includes(user.email)) {
      await auth.admin.deleteUser(user.id);
    }
  }
}

export async function fillSignIn(page: Page, { email, password }: Account) {
  // Par rôle : Next.js garde la page précédente, cachée, avec ses champs.
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page
    .getByRole("textbox", { name: "Mot de passe", exact: true })
    .fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

export async function signIn(page: Page, account: Account) {
  await page.goto("/connexion");
  await fillSignIn(page, account);
  await expect(page).toHaveURL("/compte");
  await expect(page.getByRole("heading", { name: /^Bonjour/ })).toBeVisible();
}

/** E-mails écrits par le site pour cette adresse, du plus ancien au dernier. */
export async function readEmails(email: string): Promise<string[]> {
  const files = await readdir(".emails").catch(() => []);
  const contents = await Promise.all(
    files.sort().map((file) => readFile(`.emails/${file}`, "utf8")),
  );
  return contents.filter((content) => content.startsWith(`À : ${email}\n`));
}

export async function waitForLink(email: string, count = 1): Promise<string> {
  await expect
    .poll(async () => (await readEmails(email)).length)
    .toBeGreaterThanOrEqual(count);
  const last = (await readEmails(email)).at(-1)!;
  return last.match(/http\S+\/auth\/confirm\S+/)![0];
}

/** Lien du reçu, ou d'une demande faite sur la page de suivi. */
export async function waitForAccessLink(
  email: string,
  count = 1,
): Promise<string> {
  await expect
    .poll(async () => (await readEmails(email)).length)
    .toBeGreaterThanOrEqual(count);
  const last = (await readEmails(email)).at(-1)!;
  return last.match(/http\S+\/commande\/acces\/\S+/)![0];
}

/**
 * Retire de la vente le produit d'un test, même s'il a échoué. Il ne peut pas
 * être supprimé : une commande y fait référence.
 */
export async function archiveProduct(slug: string, account: Account) {
  const client = createClient(
    SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const session = await client.auth.signInWithPassword(account);
  if (session.error) throw session.error;
  const { error } = await client
    .from("products")
    .update({ status: "archive" })
    .eq("slug", slug);
  if (error) throw error;
}
