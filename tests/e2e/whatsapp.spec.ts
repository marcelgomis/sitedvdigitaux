import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { testAsCustomer as test } from "./client";
import { canUseAccounts, newEmail, signIn, waitForAccessLink } from "./comptes";

test.use({ baseURL: "http://localhost:3103" });

/** Un texte différent entre la construction et l'affichage est une erreur. */
const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on("pageerror", ({ message }) => errors.push(message));
});
test.afterEach(() => expect(errors).toEqual([]));

/** Passe commande, et rend la référence écrite dans le message WhatsApp. */
async function order(page: Page, email: string) {
  await page.goto("/commande?produit=budget-de-commerce");
  await expect(page.getByLabel("Wave")).toBeChecked();
  await expect(page.getByLabel("Carte bancaire")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Écrivez-nous sur WhatsApp" }),
  ).toHaveAttribute("href", "https://wa.me/221770000000");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("textbox", { name: "Téléphone" }).fill("77 000 00 00");
  await page.getByRole("button", { name: "Commander" }).click();

  await expect(page).toHaveURL("/commande/retour");
  await expect(
    page.getByRole("heading", { name: "Payez votre commande sur WhatsApp" }),
  ).toBeVisible();
  const href = await page
    .getByRole("link", { name: "Écrire sur WhatsApp" })
    .getAttribute("href");
  const url = new URL(href!);
  expect(url.origin + url.pathname).toBe("https://wa.me/221770000000");
  return url.searchParams.get("text")!.match(/CMD-[0-9A-F]{8}/)![0];
}

test("une commande se paie en écrivant sur WhatsApp", async ({ page }) => {
  await order(page, newEmail());
  await expect(page.getByRole("link", { name: /^Télécharger/ })).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  // Le client ferme la page, puis retrouve sa commande.
  await page.goto("/suivi");
  await page.getByRole("link", { name: "Ouvrir ma dernière commande" }).click();
  await expect(
    page.getByRole("link", { name: "Écrire sur WhatsApp" }),
  ).toBeVisible();
});

test("l'administrateur confirme, le client a accès à son fichier", async ({
  page,
  browser,
}) => {
  const { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } = process.env;
  test.skip(
    !canUseAccounts || !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
    "Supabase ou l'administrateur de test n'est pas configuré",
  );
  const email = newEmail();
  const reference = await order(page, email);

  const admin = await (
    await browser.newContext({ baseURL: "http://localhost:3103" })
  ).newPage();
  await signIn(admin, {
    email: E2E_ADMIN_EMAIL!,
    password: E2E_ADMIN_PASSWORD!,
  });
  await admin.goto(`/admin/commandes/${reference}`);
  await expect(
    admin.getByRole("button", { name: "Vérifier maintenant" }),
  ).toHaveCount(0);
  await admin.getByLabel("J’ai vu l’argent arriver sur mon compte.").check();
  await admin.getByRole("button", { name: "Confirmer et livrer" }).click();
  await expect(admin.getByText("En attente → Payée")).toBeVisible();

  // La page du client se met à jour sans qu'il la recharge.
  await expect(
    page.getByRole("heading", { name: "Paiement confirmé" }),
  ).toBeVisible({ timeout: 15_000 });
  // L'accès est ouvert, mais un produit d'exemple n'a pas de vrai fichier : le
  // faux n'est jamais livré quand l'argent est réel.
  const file = page.getByRole("link", { name: /^Télécharger/ });
  const answer = await page.request.get((await file.getAttribute("href"))!);
  expect(answer.status()).toBe(503);
  expect(await answer.text()).toContain("Votre achat est bien enregistré");
  expect(await waitForAccessLink(email)).toContain("/commande/acces/");
});
