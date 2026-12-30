import { randomBytes, randomInt } from "node:crypto";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  archiveProduct,
  canUseAccounts,
  createAccount,
  removeAccounts,
  signIn,
  waitForAccessLink,
} from "./comptes";

const { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } = process.env;
test.skip(
  !canUseAccounts || !E2E_ADMIN_EMAIL || !E2E_ADMIN_PASSWORD,
  "Supabase ou l'administrateur de test n'est pas configuré",
);

test.use({
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => randomInt(1, 255);
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
});

const admin = { email: E2E_ADMIN_EMAIL!, password: E2E_ADMIN_PASSWORD! };
const code = randomBytes(4).toString("hex");
const title = `Produit de test ${code}`;
const slug = `produit-de-test-${code}`;

async function expectAccessible(page: Page) {
  // Le titre arrive après le reste quand la page vient de se mettre à jour.
  await expect(page).toHaveTitle(/\S/);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
}

/** PNG d'un pixel. */
const pixel = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

let buyer: { email: string; password: string } | undefined;
test.afterEach(async () => {
  await archiveProduct(slug, admin);
  if (buyer) await removeAccounts(buyer);
});

test("un produit de sa création à son remboursement", async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000);
  const content = Buffer.from(`%PDF-1.4\n${code}`);

  await signIn(page, admin);
  await page.goto("/admin/produits/nouveau");
  await page.getByLabel("Titre", { exact: true }).fill(title);
  await page.getByLabel("Résumé").fill("Un produit créé par un test.");
  await page.getByLabel("Description").fill("Premier.\n\nSecond.");
  await page.getByLabel("Prix en FCFA", { exact: true }).fill("1500");
  await page.getByLabel("Ancien prix en FCFA").fill("1000");
  await page.getByLabel("Ce que contient le fichier").fill("1 page");
  await page.getByLabel("Titre court").fill("Test");
  await page.getByRole("button", { name: "Créer le brouillon" }).click();
  // Une erreur garde la saisie.
  await expect(
    page.getByText("L’ancien prix doit être plus élevé que le prix actuel."),
  ).toBeVisible();
  await expect(page.getByLabel("Titre", { exact: true })).toHaveValue(title);
  await page.getByLabel("Ancien prix en FCFA").fill("2000");
  await page.getByRole("button", { name: "Créer le brouillon" }).click();
  await expect(page).toHaveURL(/\/admin\/produits\/[0-9a-f-]{36}$/);

  // Un brouillon est invisible, et ne se vend pas sans fichier.
  await page.getByRole("button", { name: "Mettre en vente" }).click();
  await expect(
    page.getByText("Envoyez d’abord le fichier vendu."),
  ).toBeVisible();
  const visitor = await browser.newPage();
  await visitor.goto(`/produits/${slug}`);
  await expect(visitor.getByText("Cette page n’existe pas")).toBeVisible();

  const file = page.getByLabel("Envoyer le fichier");
  const image = page.getByLabel("Envoyer une image");
  await file.setInputFiles({
    name: "piege.exe",
    mimeType: "application/pdf",
    buffer: content,
  });
  await expect(page.getByText(/^Format refusé/)).toBeVisible();
  await file.setInputFiles({
    name: "guide.pdf",
    mimeType: "application/pdf",
    buffer: content,
  });
  await expect(page.getByText(/^Version 1,/)).toBeVisible();
  await image.setInputFiles({
    name: "couverture.png",
    mimeType: "image/png",
    buffer: pixel,
  });
  await expect(page.getByLabel("Remplacer l’image")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Mettre en vente" }).click();
  await expect(
    page.getByRole("button", { name: "Retirer de la vente" }),
  ).toBeVisible();

  // Achat par un client connecté.
  buyer = await createAccount();
  const customer = await (await browser.newContext()).newPage();
  await signIn(customer, buyer);
  await customer.goto(`/produits/${slug}`);
  await expect(customer.getByRole("heading", { level: 1 })).toHaveText(title);
  await customer.goto(`/commande?produit=${slug}`);
  await customer.getByLabel("E-mail").fill(buyer.email);
  await customer
    .getByRole("textbox", { name: "Téléphone" })
    .fill("77 000 00 00");
  await customer.getByRole("button", { name: /^Payer/ }).click();
  await customer.getByRole("button", { name: "Accepter le paiement" }).click();
  await expect(
    customer.getByRole("heading", { name: "Paiement confirmé" }),
  ).toBeVisible();

  // Le vrai fichier est livré, par une adresse de courte durée.
  const link = customer.getByRole("link", { name: /^Télécharger/ });
  const downloading = customer.waitForEvent("download");
  await link.click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe(`${slug}.pdf`);
  expect(await readFile(await download.path())).toEqual(content);
  const href = (await link.getAttribute("href"))!;

  // Le reçu ouvre la commande sur un appareil où personne n'est connecté.
  const receipt = await waitForAccessLink(buyer.email);
  const elsewhere = await (await browser.newContext()).newPage();
  await elsewhere.goto(receipt);
  await expect(elsewhere).toHaveURL("/commande/retour");
  await expect(
    elsewhere.getByRole("heading", { name: "Paiement confirmé" }),
  ).toBeVisible();

  // Avis : invisible avant l'accord de l'administrateur.
  await customer.goto("/compte/achats");
  await customer.locator("summary", { hasText: title }).click();
  await customer.getByLabel("Note").selectOption("4");
  await customer.getByLabel("Votre avis").fill(`Avis de test ${code}`);
  await customer.getByRole("button", { name: "Envoyer mon avis" }).click();
  await expect(customer.getByText(/^Merci ! Votre avis/)).toBeVisible();
  await expectAccessible(customer);
  await customer.goto(`/produits/${slug}`);
  await expect(customer.getByText(`Avis de test ${code}`)).toHaveCount(0);

  await page.goto("/admin/avis");
  const review = page
    .getByRole("listitem")
    .filter({ hasText: `Avis de test ${code}` });
  await review.getByRole("button", { name: "Publier" }).click();
  await expect(
    review.getByRole("button", { name: "Retirer du site" }),
  ).toBeVisible();
  await customer.goto(`/produits/${slug}`);
  await expect(customer.getByText(`Avis de test ${code}`)).toBeVisible();

  // Remboursement : l'accès se ferme partout.
  await page.goto(`/admin/commandes?q=${encodeURIComponent(buyer.email)}`);
  await page.getByRole("link", { name: /^CMD-/ }).click();
  await expect(page.getByText("Téléchargements : 1")).toBeVisible();
  await expectAccessible(page);
  await page
    .getByLabel("Le client a déjà été remboursé chez le prestataire.")
    .check();
  await page.getByRole("button", { name: "Marquer comme remboursée" }).click();
  await expect(page.getByText("Payée → Remboursée")).toBeVisible();
  expect((await customer.request.get(href)).status()).toBe(404);
  await elsewhere.reload();
  await expect(
    elsewhere.getByRole("heading", { name: "Commande remboursée" }),
  ).toBeVisible();
});

test("un rayon de sa création à sa suppression", async ({ page }) => {
  const name = `Rayon de test ${code}`;
  await signIn(page, admin);
  await page.goto("/admin/rayons/nouveau");
  await page.getByLabel("Nom").fill(name);
  await page.getByLabel("Description").fill("Créé par un test.");
  await page.getByLabel("Ordre d’affichage").fill("900");
  await page.getByRole("button", { name: "Créer le rayon" }).click();
  await expect(page).toHaveURL("/admin/rayons");

  try {
    await page.goto("/");
    await expect(page.getByRole("link", { name })).toBeVisible();

    // Le même nom est refusé, et la saisie reste.
    await page.goto("/admin/rayons/nouveau");
    await page.getByLabel("Nom").fill(name);
    await page.getByLabel("Description").fill("Doublon.");
    await page.getByRole("button", { name: "Créer le rayon" }).click();
    await expect(
      page.getByText("Un autre rayon porte déjà ce nom."),
    ).toBeVisible();
    await expect(page.getByLabel("Nom")).toHaveValue(name);

    // Un rayon utilisé ne propose pas la suppression.
    await page.goto("/admin/rayons");
    await page.getByRole("link", { name: "Création" }).click();
    await expect(
      page.getByText(/^Ce rayon contient des produits/),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Supprimer" })).toHaveCount(
      0,
    );
  } finally {
    await page.goto("/admin/rayons");
    await page.getByRole("link", { name }).click();
    await page.getByLabel("Description").fill("Modifié par un test.");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Le rayon est enregistré.")).toBeVisible();
    await expectAccessible(page);
    await page.getByLabel(/^Je veux supprimer ce rayon/).check();
    await page.getByRole("button", { name: "Supprimer" }).click();
    await expect(page).toHaveURL("/admin/rayons");
  }
  await expect(page.getByRole("link", { name })).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByRole("link", { name })).toHaveCount(0);
});
