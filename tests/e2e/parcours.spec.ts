import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
}

async function pay(page: Page, choice: string) {
  await page.getByLabel("E-mail").fill("client@example.com");
  await page.getByRole("textbox", { name: "Téléphone" }).fill("77 000 00 00");
  await page.getByRole("button", { name: /^Payer/ }).click();
  await expect(page).toHaveURL(/\/paiement-simule\//);
  await page.getByRole("button", { name: choice }).click();
  await expect(page).toHaveURL("/commande/retour");
}

test("du catalogue au téléchargement", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox", { name: "Rechercher un produit" });
  await search.fill("whatsapp");
  await search.press("Enter");
  await expect(page).toHaveURL("/produits?q=whatsapp");
  await expect(page.getByText(/résultats? pour « whatsapp »/)).toBeVisible();

  await page
    .getByRole("link", { name: "Vendre sur WhatsApp, pas à pas" })
    .first()
    .click();
  await expect(page).toHaveURL("/produits/vendre-sur-whatsapp");
  await page.getByRole("button", { name: "Ajouter au panier" }).click();
  await page.getByRole("link", { name: "Dans le panier, voir" }).click();
  await expect(page).toHaveURL("/panier");
  await expect(
    page.getByRole("button", { name: /^Retirer Vendre sur WhatsApp/ }),
  ).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("link", { name: "Passer au paiement" }).click();
  await pay(page, "Accepter le paiement");
  await expect(
    page.getByRole("heading", { name: "Paiement confirmé" }),
  ).toBeVisible();
  await expectAccessible(page);

  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: /^Télécharger/ }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("vendre-sur-whatsapp.txt");
  expect(await readFile(await download.path(), "utf8")).toContain(
    "Vendre sur WhatsApp",
  );

  await page.goto("/panier");
  await expect(page.getByText("Votre panier est vide")).toBeVisible();
});

test("un fichier payé reste fermé aux autres visiteurs", async ({
  page,
  browser,
}) => {
  await page.goto("/commande?produit=budget-de-commerce");
  await pay(page, "Accepter le paiement");
  const href = await page
    .getByRole("link", { name: /^Télécharger/ })
    .getAttribute("href");
  expect((await page.request.get(href!)).status()).toBe(200);

  const stranger = await browser.newContext();
  const { origin } = new URL(page.url());
  expect((await stranger.request.get(origin + href)).status()).toBe(404);
  await stranger.close();
});

test("un paiement refusé garde le panier et permet de réessayer", async ({
  page,
}) => {
  await page.goto("/produits/budget-de-commerce");
  await page.getByRole("button", { name: "Ajouter au panier" }).click();
  await expect(
    page.getByRole("link", { name: "Dans le panier, voir" }),
  ).toBeVisible();
  await page.goto("/commande");
  await pay(page, "Refuser le paiement");
  await expect(
    page.getByRole("heading", { name: "Le paiement n’a pas abouti" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^Télécharger/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Réessayer le paiement" }).click();
  await expect(page.getByRole("button", { name: /^Payer/ })).toBeVisible();
  await page.goto("/panier");
  await expect(page.getByRole("button", { name: /^Retirer/ })).toHaveCount(1);
});

test("un paiement en attente se confirme sans recharger", async ({
  page,
  context,
}) => {
  await page.goto("/commande?produit=budget-de-commerce");
  await pay(page, "Revenir sans payer");
  await expect(
    page.getByRole("heading", { name: "Vérification du paiement" }),
  ).toBeVisible();

  const resume = page.getByRole("link", { name: "Reprendre le paiement" });
  const other = await context.newPage();
  await other.goto((await resume.getAttribute("href"))!);
  await other.getByRole("button", { name: "Accepter le paiement" }).click();
  await expect(
    other.getByRole("heading", { name: "Paiement confirmé" }),
  ).toBeVisible();
  await other.close();
  await page.bringToFront();
  await expect(
    page.getByRole("heading", { name: "Paiement confirmé" }),
  ).toBeVisible({
    timeout: 12_000,
  });
});

test("un montant incorrect ne livre rien", async ({ page }) => {
  await page.goto("/commande?produit=budget-de-commerce");
  await pay(page, "Payer un montant incorrect");
  await expect(
    page.getByRole("heading", { name: "Paiement en cours de contrôle" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^Télécharger/ })).toHaveCount(0);
});

test("le serveur refuse un téléphone invalide et garde la saisie", async ({
  page,
}) => {
  await page.goto("/commande?produit=budget-de-commerce");
  await page.getByLabel("E-mail").fill("client@example.com");
  await page.getByRole("textbox", { name: "Téléphone" }).fill("12");
  await page.getByLabel(/^Orange Money/).check();
  await page.getByRole("button", { name: /^Payer/ }).click();
  await expect(
    page.getByText("Indiquez un numéro de téléphone valide."),
  ).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue("client@example.com");
  await expect(page.getByRole("textbox", { name: "Téléphone" })).toHaveValue(
    "12",
  );
  await expect(page.getByLabel(/^Orange Money/)).toBeChecked();
  await expectAccessible(page);
});

test("un prix modifié dans la page est refusé", async ({ page }) => {
  await page.goto("/commande?produit=budget-de-commerce");
  await page.getByLabel("E-mail").fill("client@example.com");
  await page.getByRole("textbox", { name: "Téléphone" }).fill("77 000 00 00");
  await page
    .locator('input[name="expectedTotal"]')
    .evaluate((input: HTMLInputElement) => (input.value = "1"));
  await page.getByRole("button", { name: /^Payer/ }).click();
  await expect(page.getByText(/Un prix a changé/)).toBeVisible();
  await expect(page).toHaveURL(/\/commande\?/);
});

test("les filtres, le tri et les pages vivent dans l'adresse", async ({
  page,
}, testInfo) => {
  await page.goto("/produits");
  await expect(page.getByText("20 produits disponibles")).toBeVisible();
  await page.getByRole("link", { name: "Page suivante" }).click();
  await expect(page).toHaveURL("/produits?page=2");

  const isMobile = testInfo.project.name === "mobile";
  if (isMobile) await page.getByRole("button", { name: "Filtres" }).click();
  const filters = isMobile
    ? page.getByRole("dialog")
    : page.getByRole("complementary", { name: "Filtres" });
  await filters.getByLabel("E-books").check();
  await filters.getByRole("button", { name: "Appliquer" }).click();
  await expect(page).toHaveURL("/produits?format=ebook");

  await page.getByLabel("Trier par").selectOption("prix-asc");
  await expect(page).toHaveURL("/produits?format=ebook&tri=prix-asc");
  await page.goBack();
  await expect(page).toHaveURL("/produits?format=ebook");
  await expect(page.getByLabel("Trier par")).toHaveValue("recents");

  await page.getByRole("link", { name: "Tout effacer" }).click();
  await expect(page).toHaveURL("/produits");
});

test("les favoris restent après rechargement", async ({ page }) => {
  await page.goto("/produits");
  const heart = page
    .getByRole("main")
    .getByRole("button", { name: /^Favori/ })
    .first();
  const name = (await heart.getAttribute("aria-label"))!;
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await page.goto("/favoris");
  await page.reload();
  const saved = page.getByRole("main").getByRole("button", { name });
  await expect(saved).toBeVisible();
  await saved.click();
  await expect(page.getByText("Aucun favori")).toBeVisible();
});

test("un produit retiré de la vente est signalé dans le panier", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "boutique-v1",
      JSON.stringify({
        state: { cart: ["ancien-produit"], favorites: [] },
        version: 0,
      }),
    ),
  );
  await page.goto("/panier");
  await expect(page.getByText(/n’est plus en vente/)).toBeVisible();
  await page.getByRole("button", { name: "Le retirer" }).click();
  await expect(page.getByText("Votre panier est vide")).toBeVisible();
});
