import { expect, test } from "@playwright/test";

test.describe("mobile", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "réservé au mobile");
  });

  test("le menu s'utilise au clavier", async ({ page }) => {
    await page.goto("/produits");
    const trigger = page.getByRole("button", { name: "Ouvrir le menu" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link", { name: "Explorer" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    // Le focus reste dans le menu tant qu'il est ouvert.
    for (let index = 0; index < 15; index++) await page.keyboard.press("Tab");
    expect(
      await menu.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("un lien du menu change de page et ferme le menu", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ouvrir le menu" }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "Favoris" })
      .click();
    await expect(page).toHaveURL("/favoris");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("la fiche produit remplace la barre du bas par l'achat", async ({
    page,
  }) => {
    const tabs = page.getByRole("navigation", { name: "Navigation rapide" });
    await page.goto("/produits");
    await expect(tabs).toBeVisible();
    await page.goto("/produits/vendre-sur-whatsapp");
    await expect(tabs).toBeHidden();
    await expect(page.getByRole("link", { name: "Acheter" })).toBeInViewport();
  });

  test("les filtres s'ouvrent et se ferment", async ({ page }) => {
    await page.goto("/produits");
    await page.getByRole("button", { name: "Filtres" }).click();
    const dialog = page.getByRole("dialog", { name: "Filtres" });
    await expect(dialog.getByLabel("En promotion")).toBeVisible();
    await dialog.getByRole("button", { name: "Fermer les filtres" }).click();
    await expect(dialog).toBeHidden();
  });
});

test("la galerie change de vue", async ({ page }) => {
  await page.goto("/produits/vendre-sur-whatsapp");
  const button = page.getByRole("button", { name: "Voir : Sommaire" });
  await button.click();
  await expect(page.getByText("Au sommaire")).toBeInViewport({ ratio: 1 });
  await expect(button).toHaveAttribute("aria-current", "true");
});

test("un mot de passe ne part jamais dans l'adresse", async ({
  page,
  browser,
}) => {
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill("test@example.com");
  await page.getByLabel("Mot de passe").fill("mot-de-passe-test");
  await page.getByRole("button", { name: "Se connecter" }).click();
  // La ligne vide est l'annonceur de navigation de Next.js.
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();
  expect(page.url()).not.toContain("mot-de-passe-test");

  // Même chose si le formulaire part avant le chargement de JavaScript.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  const response = await plain.request.get(page.url());
  expect(await response.text()).toMatch(/<form[^>]*method="POST"/i);
  await context.close();
});

test("une recherche tapée avant la fin du chargement n'est pas perdue", async ({
  page,
}) => {
  let release = () => {};
  const typed = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await typed;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const search = page.getByRole("searchbox", { name: "Rechercher un produit" });
  // Avant l'arrivée des styles, les champs mobile et ordinateur coexistent.
  await expect(search).toHaveCount(1);
  await search.fill("whatsapp");
  release();
  await page.waitForLoadState("networkidle");
  await expect(search).toHaveValue("whatsapp");
  await search.press("Enter");
  await expect(page).toHaveURL("/produits?q=whatsapp");

  // Le champ suit ensuite l'adresse.
  await expect(search).toHaveValue("whatsapp");
  await page.goBack();
  await expect(search).toHaveValue("");
});
