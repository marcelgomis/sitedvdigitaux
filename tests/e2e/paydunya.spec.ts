import { createHash } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { testAsCustomer as test } from "./client";
import { newEmail, readEmails, waitForAccessLink } from "./comptes";
import { cronSecret, masterKey } from "./paydunya/cles";

const CONTROL = "http://localhost:3102/controle/";

test.use({
  baseURL: "http://localhost:3101",
  // Le vrai navigateur garde la page précédente en mémoire : le test aussi.
  launchOptions: { ignoreDefaultArgs: ["--disable-back-forward-cache"] },
});

test.beforeEach(async ({ context }) => {
  await context.route("https://app.paydunya.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>PayDunya</title><h1>Page de PayDunya</h1>",
    }),
  );
});

const payButton = (page: Page) => page.getByRole("button", { name: /^Payer/ });

async function fillCheckout(page: Page, email: string) {
  await page.goto("/commande?produit=budget-de-commerce");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("textbox", { name: "Téléphone" }).fill("77 000 00 00");
}

const expectPaydunya = (page: Page) =>
  expect(page.getByRole("heading", { name: "Page de PayDunya" })).toBeVisible();

async function invoicesOf(page: Page, email: string): Promise<string[]> {
  const response = await page.request.get(CONTROL + encodeURIComponent(email));
  return response.json();
}

/** Passe commande et rend la référence de la facture. */
async function order(page: Page, email: string) {
  await fillCheckout(page, email);
  await payButton(page).click();
  await expectPaydunya(page);
  const [token] = await invoicesOf(page, email);
  return token;
}

const decide = (page: Page, token: string, status: string) =>
  page.request.post(CONTROL + token, { data: { status } });

const notify = (page: Page, token: string, key = masterKey) =>
  page.request.post("/api/paiement/notification", {
    form: {
      "data[hash]": createHash("sha512").update(key).digest("hex"),
      "data[status]": "completed",
      "data[invoice][token]": token,
    },
  });

test("un double clic ne crée qu'une seule facture", async ({ page }) => {
  const email = newEmail();
  await fillCheckout(page, email);
  await payButton(page).dblclick();
  await expectPaydunya(page);
  expect(await invoicesOf(page, email)).toHaveLength(1);
});

test("après un retour arrière, on peut payer à nouveau", async ({ page }) => {
  const email = newEmail();
  // Par le panier, sans recharger : le navigateur garde alors la page.
  await page.goto("/produits/budget-de-commerce");
  await page.getByRole("button", { name: "Ajouter au panier" }).click();
  await page.getByRole("link", { name: "Dans le panier, voir" }).click();
  await page.getByRole("link", { name: "Passer au paiement" }).click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("textbox", { name: "Téléphone" }).fill("77 000 00 00");
  await payButton(page).click();
  await expectPaydunya(page);

  // goBack attend un chargement, qui n'a pas lieu pour une page gardée.
  await page.evaluate(() => history.back()).catch(() => {});
  await expect(page).toHaveURL("/commande");
  await expect(payButton(page)).toBeEnabled();
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("textbox", { name: "Téléphone" }).fill("77 000 00 00");
  await payButton(page).click();
  await expectPaydunya(page);
  expect(await invoicesOf(page, email)).toHaveLength(2);
});

test("le client paie sans revenir : la notification livre la commande", async ({
  page,
}) => {
  const email = newEmail();
  const token = await order(page, email);

  // Une notification ne suffit pas : PayDunya doit confirmer le paiement.
  expect((await notify(page, token)).status()).toBe(200);
  expect((await notify(page, token, "une-autre-cle")).status()).toBe(403);
  await page.goto("/commande/retour");
  await expect(
    page.getByRole("heading", { name: "Vérification du paiement" }),
  ).toBeVisible();
  await page.goto("about:blank");

  await decide(page, token, "completed");
  // Un envoi en double, au même moment, ne livre qu'une fois.
  const answers = await Promise.all([notify(page, token), notify(page, token)]);
  expect(answers.map((answer) => answer.status())).toEqual([200, 200]);
  const link = await waitForAccessLink(email);
  expect(await readEmails(email)).toHaveLength(1);

  await page.context().clearCookies();
  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: "Paiement confirmé" }),
  ).toBeVisible();
});

test("une notification perdue est rattrapée", async ({ page }) => {
  const email = newEmail();
  const token = await order(page, email);
  await decide(page, token, "completed");
  const answer = await page.request.get("/api/taches/rapprochement", {
    headers: { authorization: `Bearer ${cronSecret}` },
  });
  expect(answer.status()).toBe(200);
  await waitForAccessLink(email);
});

test("un paiement annulé chez PayDunya se termine clairement", async ({
  page,
}) => {
  const token = await order(page, newEmail());
  await decide(page, token, "cancelled");
  await page.goto("/commande/retour");
  await expect(
    page.getByRole("heading", { name: "Le paiement n’a pas abouti" }),
  ).toBeVisible();
});

test("PayDunya en panne : le client est prévenu et garde sa saisie", async ({
  page,
}) => {
  const email = `panne-${newEmail()}`;
  await fillCheckout(page, email);
  await payButton(page).click();
  await expect(page.getByText(/Aucun montant n’a été débité/)).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue(email);
  await expect(payButton(page)).toBeEnabled();
});

test("une coupure de réseau au paiement garde la saisie", async ({
  page,
  context,
}) => {
  const email = newEmail();
  await fillCheckout(page, email);
  await page.getByLabel(/^Orange Money/).check();
  await context.setOffline(true);
  await payButton(page).click();
  await expect(page.getByText(/^L’envoi n’a pas abouti/)).toBeVisible();
  await context.setOffline(false);

  await expect(page.getByLabel("E-mail")).toHaveValue(email);
  await expect(page.getByRole("textbox", { name: "Téléphone" })).toHaveValue(
    "77 000 00 00",
  );
  await expect(page.getByLabel(/^Orange Money/)).toBeChecked();
  await payButton(page).click();
  await expectPaydunya(page);
});
