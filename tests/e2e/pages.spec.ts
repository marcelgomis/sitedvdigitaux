import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const paths = [
  "/",
  "/produits",
  "/produits?page=2",
  "/produits?q=introuvable",
  "/categories/creation",
  "/produits/vendre-sur-whatsapp",
  "/produits/budget-de-commerce",
  "/favoris",
  "/panier",
  "/commande",
  "/commande?produit=vendre-sur-whatsapp",
  "/commande/retour",
  "/suivi",
  "/connexion",
  "/inscription",
  "/mot-de-passe-oublie",
  "/nouveau-mot-de-passe",
  "/compte",
  "/compte/achats",
  "/compte/parametres",
  "/admin",
  "/admin/produits",
  "/admin/produits/nouveau",
  "/admin/commandes",
  "/admin/avis",
];

const widths = [360, 390, 768, 1280];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const path of paths) {
  test(`${path} s'affiche bien et reste accessible`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    // Le nom du site apparaît une seule fois dans le titre.
    expect((await page.title()).split("ZENTROsn")).toHaveLength(2);

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map(({ target }) => target.join(" ")),
      })),
    ).toEqual([]);

    expect(errors).toEqual([]);
  });
}

// On compare à la largeur demandée : window.innerWidth s'étire avec la page.
for (const width of widths) {
  test(`aucune page ne déborde à ${width} px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "ordinateur", "largeur déjà imposée");
    await page.setViewportSize({ width, height: 844 });
    const overflowing: string[] = [];
    for (const path of paths) {
      await page.goto(path);
      const actual = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      if (actual > width) overflowing.push(`${path} : ${actual} px`);
    }
    expect(overflowing).toEqual([]);
  });
}

test("aucun lien interne n'est mort", async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "identique sur ordinateur");
  const links = new Set<string>();
  for (const path of paths) {
    await page.goto(path);
    const hrefs = await page
      .locator("a[href^='/']")
      .evaluateAll((items) => items.map((item) => item.getAttribute("href")!));
    hrefs.forEach((href) => links.add(href));
  }
  const dead: string[] = [];
  for (const href of links) {
    const response = await request.get(href);
    if (!response.ok()) dead.push(`${response.status()} ${href}`);
  }
  expect(links.size).toBeGreaterThan(20);
  expect(dead).toEqual([]);
});

test("les adresses inconnues affichent la page introuvable", async ({
  page,
}) => {
  expect((await page.goto("/inconnu"))?.status()).toBe(404);
  await expect(page.getByText("Cette page n’existe pas")).toBeVisible();

  // Pour un produit, la réponse commence avant la recherche : le statut reste
  // 200, et c'est la balise noindex qui écarte la page des moteurs.
  for (const path of ["/produits/inconnu", "/categories/inconnu"]) {
    await page.goto(path);
    await expect(page.getByText("Cette page n’existe pas")).toBeVisible();
    await expect(
      page.locator('meta[name="robots"][content="noindex"]').first(),
    ).toBeAttached();
  }
});

test("les en-têtes de sécurité sont présents", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers["x-powered-by"]).toBeUndefined();
});
