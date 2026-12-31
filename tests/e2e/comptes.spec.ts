import { randomInt } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  type Account,
  canUseAccounts,
  createAccount,
  fillSignIn,
  newEmail,
  newPassword,
  readEmails,
  removeAccounts,
  signIn,
  waitForLink,
} from "./comptes";

test.skip(!canUseAccounts, "Supabase n'est pas configuré");

// Une adresse par test : les limites d'essais ne se mélangent pas.
test.use({
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => randomInt(1, 255);
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
});

/** Page entière, puis les demandes partielles que fait Next.js en navigant. */
const partialRequests: Record<string, string>[] = [
  {},
  { RSC: "1" },
  { RSC: "1", "Next-Router-Prefetch": "1" },
];

let created: { email: string }[] = [];
async function account(): Promise<Account> {
  const user = await createAccount();
  created.push(user);
  return user;
}
test.afterEach(async () => {
  await removeAccounts(...created);
  created = [];
});

const checkout = "/commande?produit=budget-de-commerce";

async function buy(page: Page, email: string) {
  await page.goto(checkout);
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("textbox", { name: "Téléphone" }).fill("77 000 00 00");
  await page.getByRole("button", { name: /^Payer/ }).click();
  await page.getByRole("button", { name: "Accepter le paiement" }).click();
  await expect(
    page.getByRole("heading", { name: "Paiement confirmé" }),
  ).toBeVisible();
}

async function choosePassword(page: Page, link: string, password: string) {
  await page.goto(link);
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page).toHaveURL(/\/nouveau-mot-de-passe/);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByLabel("Confirmer le mot de passe").fill(password);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL("/compte");
}

const signOut = (page: Page) =>
  page.getByRole("button", { name: "Se déconnecter" }).click();

test("inscription pour acheter, achat, déconnexion et retour", async ({
  page,
}) => {
  const user = { email: newEmail(), password: newPassword() };
  created.push(user);

  // Tout se regarde sans compte. « Acheter » mène à l'inscription.
  await page.goto("/produits/budget-de-commerce");
  await page.getByRole("link", { name: "Acheter" }).click();
  await expect(page).toHaveURL(
    "/inscription?suite=%2Fcommande%3Fproduit%3Dbudget-de-commerce",
  );
  await expect(
    page.getByRole("heading", { name: "Créez votre compte pour commander" }),
  ).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  const signUp = page.getByRole("button", { name: "Créer mon compte" });
  await page.getByLabel("Nom").fill("Fatou Diop");
  await page.getByLabel("E-mail").fill(user.email);
  const password = page.getByLabel("Mot de passe", { exact: true });
  await password.fill(user.password);
  await page.getByLabel("Confirmer le mot de passe").fill("autre-mot-de-passe");
  await signUp.click();
  await expect(
    page.getByText("Les deux mots de passe sont différents."),
  ).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue(user.email);

  // Sans attendre l'e-mail, le client arrive sur sa commande.
  await password.fill(user.password);
  await page.getByLabel("Confirmer le mot de passe").fill(user.password);
  await signUp.click();
  await expect(page).toHaveURL(checkout);
  await expect(page.getByRole("textbox", { name: "E-mail" })).toHaveValue(
    user.email,
  );
  await buy(page, user.email);
  expect((await readEmails(user.email))[0]).toContain("Votre compte est prêt");
  await page.goto("/compte");
  await expect(
    page.getByRole("heading", { name: "Bonjour Fatou Diop" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Voir mes fichiers" }).click();
  const file = page.getByRole("link", { name: /^Télécharger/ });
  const href = (await file.getAttribute("href"))!;
  expect((await page.request.get(href)).status()).toBe(200);

  await signOut(page);
  await expect(page).toHaveURL("/connexion");
  expect((await page.request.get(href)).status()).toBe(404);
  await page.goto("/compte/achats");
  await expect(page).toHaveURL("/connexion?suite=%2Fcompte%2Fachats");
  await fillSignIn(page, user);
  await expect(page).toHaveURL("/compte/achats");
  await expect(file).toBeVisible();
});

test("un client ne voit rien des achats d'un autre", async ({
  page,
  browser,
}) => {
  const [a, b] = [await account(), await account()];
  await signIn(page, a);
  // Acheté en étant connecté, avec une autre adresse : l'achat suit le compte.
  await buy(page, "autre-adresse@example.com");
  await page.goto("/compte/achats");
  const href = (await page
    .getByRole("link", { name: /^Télécharger/ })
    .getAttribute("href"))!;

  const { origin } = new URL(page.url());
  const context = await browser.newContext({ baseURL: origin });
  const otherPage = await context.newPage();
  await signIn(otherPage, b);
  await expect(otherPage.getByText("Aucune commande")).toBeVisible();
  await otherPage.goto("/compte/achats");
  await expect(otherPage.getByText("Aucun fichier")).toBeVisible();
  expect((await otherPage.request.get(href)).status()).toBe(404);
  await context.close();
});

test("un client n'entre pas dans l'administration", async ({ page }) => {
  await signIn(page, await account());
  await expect(page.getByRole("link", { name: "Administration" })).toHaveCount(
    0,
  );
  for (const [path, secret] of [
    ["/admin", "Ventes par produit"],
    ["/admin/commandes", "Référence ou e-mail"],
    ["/admin/avis", "Avis à modérer"],
    ["/admin/produits/nouveau", "Il reste invisible"],
  ]) {
    await page.goto(path);
    await expect(page.getByText("Cette page n’existe pas")).toBeVisible();
    // Ni à l'écran, ni caché dans la réponse, ni par une demande partielle.
    for (const headers of partialRequests) {
      const response = await page.request.get(path, { headers });
      expect(await response.text()).not.toContain(secret);
    }
  }
});

test("sans session valable, les pages réservées restent fermées", async ({
  request,
}) => {
  for (const path of ["/admin/commandes", "/compte"]) {
    for (const cookie of ["", "session=faux", "session.0=base64-eyJhIjoxfQ"]) {
      for (const extra of partialRequests) {
        const response = await request.get(path, {
          headers: { cookie, ...extra },
          maxRedirects: 0,
        });
        expect(response.status()).toBe(307);
        expect(response.headers().location).toContain("/connexion?suite=");
      }
    }
  }
});

test("mot de passe oublié", async ({ page, browser }) => {
  const user = await account();
  const { origin } = new URL((await page.goto("/"))!.url());
  const context = await browser.newContext({ baseURL: origin });
  const elsewhere = await context.newPage();
  await signIn(elsewhere, user);

  const ask = async (email: string) => {
    await page.goto("/mot-de-passe-oublie");
    await page.getByLabel("E-mail").fill(email);
    await page.getByRole("button", { name: "Recevoir le lien" }).click();
    await expect(
      page.getByText(`Si un compte existe avec ${email}`),
    ).toBeVisible();
  };
  // Même réponse pour une adresse inconnue, mais aucun envoi.
  const unknown = newEmail();
  await ask(unknown);
  await ask(user.email);
  const link = await waitForLink(user.email);
  expect(await readEmails(unknown)).toEqual([]);

  const password = newPassword();
  await choosePassword(page, link, password);

  // Le même lien ne sert pas deux fois.
  const stranger = await context.newPage();
  await stranger.goto(link);
  await stranger.getByRole("button", { name: "Continuer" }).click();
  await expect(stranger.getByText(/Ce lien a expiré/)).toBeVisible();
  await stranger.close();

  // L'appareil déjà connecté ne l'est plus.
  await elsewhere.goto("/compte/achats");
  await expect(elsewhere).toHaveURL(/\/connexion/);
  await fillSignIn(elsewhere, user);
  await expect(
    elsewhere.getByText("E-mail ou mot de passe incorrect."),
  ).toBeVisible();
  await fillSignIn(elsewhere, { ...user, password });
  await expect(elsewhere).toHaveURL(/\/compte/);
  await context.close();
});

test("une adresse déjà inscrite garde son compte", async ({ page }) => {
  const user = await account();
  await page.goto("/inscription");
  await page.getByLabel("Nom").fill("Quelqu’un");
  await page.getByLabel("E-mail").fill(user.email);
  const password = newPassword();
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByLabel("Confirmer le mot de passe").fill(password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByText(/^Un compte existe déjà/)).toBeVisible();
  // Le mot de passe d'origine reste valable.
  await signIn(page, user);
});

test("un mot de passe ne se change pas sans lien récent", async ({ page }) => {
  await signIn(page, await account());
  await page.goto("/nouveau-mot-de-passe");
  await expect(page.getByText(/Ce lien a expiré/)).toBeVisible();
});

test("la connexion se bloque après trop d'essais", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "identique sur ordinateur");
  const user = { email: newEmail(), password: "mauvais-mot-de-passe" };
  await page.goto("/connexion");
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    await fillSignIn(page, user);
    await expect(
      page.getByText("E-mail ou mot de passe incorrect."),
    ).toBeVisible();
    await expect(page.getByLabel("E-mail")).toHaveValue(user.email);
  }
  await fillSignIn(page, user);
  await expect(page.getByText(/^Trop d’essais/)).toBeVisible();
});

test("un lien de connexion piégé reste sur le site", async ({ page }) => {
  await page.goto("/connexion?suite=https://pirate.example/compte");
  await fillSignIn(page, await account());
  await expect(page).toHaveURL("/compte");
});

test("la déconnexion ferme la dernière commande de l'appareil", async ({
  page,
}) => {
  const user = await account();
  await signIn(page, user);
  await buy(page, user.email);
  await page.goto("/compte");
  await signOut(page);
  await expect(page).toHaveURL("/connexion");
  await page.goto("/commande/retour");
  await expect(
    page.getByText("Aucune commande sur cet appareil"),
  ).toBeVisible();
});

test("une session terminée ramène à la page après connexion", async ({
  page,
}) => {
  const user = await account();
  await signIn(page, user);
  await page.goto("/compte/parametres");
  await page.getByLabel("Nom").fill("Moussa");
  await page.context().clearCookies();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page).toHaveURL("/connexion?suite=%2Fcompte%2Fparametres");
  await fillSignIn(page, user);
  await expect(page).toHaveURL("/compte/parametres");
});

test("un achat envoyé après la fin de session demande la connexion", async ({
  page,
}) => {
  const user = await account();
  await signIn(page, user);
  await page.goto(checkout);
  await page.getByRole("textbox", { name: "Téléphone" }).fill("77 000 00 00");
  await page.context().clearCookies();
  await page.getByRole("button", { name: /^Payer/ }).click();
  await expect(page).toHaveURL(
    "/connexion?suite=%2Fcommande%3Fproduit%3Dbudget-de-commerce",
  );
  await fillSignIn(page, user);
  await expect(page).toHaveURL(checkout);
  await expect(page.getByRole("button", { name: /^Payer/ })).toBeVisible();
});

test("une coupure de réseau garde la saisie, puis l'envoi réussit", async ({
  page,
  context,
}) => {
  await signIn(page, await account());
  await page.goto("/compte/parametres");
  await page.getByLabel("Nom").fill("Moussa");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/^L’envoi n’a pas abouti/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByLabel("Nom")).toHaveValue("Moussa");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(
    page.getByText("Vos informations sont enregistrées."),
  ).toBeVisible();
});

test("les favoris suivent le compte", async ({ page, browser }) => {
  const user = await account();
  const heart = (target: Page) =>
    target
      .getByRole("main")
      .getByRole("button", { name: /^Favori : Tableau de budget/ });
  await page.goto("/produits?q=budget");
  await heart(page).click();
  const merged = page.waitForResponse("**/api/favoris");
  await signIn(page, user);
  expect((await merged).status()).toBe(200);

  const { origin } = new URL(page.url());
  const context = await browser.newContext({ baseURL: origin });
  const phone = await context.newPage();
  await signIn(phone, user);
  await phone.goto("/favoris");
  await expect(heart(phone)).toHaveAttribute("aria-pressed", "true");
  const saved = phone.waitForResponse("**/api/favoris");
  await heart(phone).click();
  await saved;
  await context.close();

  await page.goto("/favoris");
  await expect(page.getByText("Aucun favori")).toBeVisible();
});

test("la déconnexion vide les favoris de l'appareil", async ({ page }) => {
  await signIn(page, await account());
  await page.goto("/produits/budget-de-commerce");
  const saved = page.waitForResponse("**/api/favoris");
  await page
    .getByRole("main")
    .getByRole("button", { name: /^Favori/ })
    .first()
    .click();
  await saved;
  await page.goto("/compte");
  await signOut(page);
  await expect(page).toHaveURL("/connexion");
  await page.goto("/favoris");
  await expect(page.getByText("Aucun favori")).toBeVisible();
});

test("le client modifie son nom et son téléphone", async ({ page }) => {
  await signIn(page, await account());
  await page.goto("/compte/parametres");
  await page.getByLabel("Téléphone").fill("12");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(
    page.getByText("Indiquez un numéro de téléphone valide."),
  ).toBeVisible();
  await page.getByLabel("Nom").fill("Moussa");
  await page.getByLabel("Téléphone").fill("77 123 45 67");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(
    page.getByText("Vos informations sont enregistrées."),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Téléphone")).toHaveValue("771234567");
  await page.goto("/compte");
  await expect(
    page.getByRole("heading", { name: "Bonjour Moussa" }),
  ).toBeVisible();
});
