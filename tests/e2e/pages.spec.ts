import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  canUseAccounts,
  createAccount,
  removeAccounts,
  signIn,
} from "./comptes";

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
  "/aide",
  "/contact",
  "/conditions-de-vente",
  "/remboursements",
  "/confidentialite",
  "/mentions-legales",
  "/connexion",
  "/inscription",
  "/mot-de-passe-oublie",
  "/nouveau-mot-de-passe",
  "/auth/confirm",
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

/** Vérifie une page : titre, accessibilité, aucune erreur. */
async function checkPage(page: Page, path: string) {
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
}

for (const path of paths) {
  test(`${path} s'affiche bien et reste accessible`, async ({ page }) => {
    await checkPage(page, path);
  });
}

const accountPaths = [
  "/compte",
  "/compte/achats",
  "/compte/parametres",
  "/commande?produit=vendre-sur-whatsapp",
];
const adminPaths = [
  "/admin",
  "/admin/produits",
  "/admin/produits/nouveau",
  "/admin/rayons",
  "/admin/rayons/nouveau",
  "/admin/commandes",
  "/admin/avis",
];

async function checkPrivatePages(page: Page, privatePaths: string[]) {
  for (const path of privatePaths) {
    await checkPage(page, path);
    const { pathname, search } = new URL(page.url());
    expect(pathname + search).toBe(path);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      const actual = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(actual, `${path} à ${width} px`).toBeLessThanOrEqual(width);
    }
  }
}

test("les pages du compte s'affichent bien", async ({ page }) => {
  test.skip(!canUseAccounts, "Supabase n'est pas configuré");
  const account = await createAccount();
  try {
    await signIn(page, account);
    await checkPrivatePages(page, accountPaths);
  } finally {
    await removeAccounts(account);
  }
});

test("les pages d'administration s'affichent bien pour un admin", async ({
  page,
}) => {
  const { E2E_ADMIN_EMAIL: email, E2E_ADMIN_PASSWORD: password } = process.env;
  test.skip(!email || !password, "aucun administrateur de test");
  await signIn(page, { email: email!, password: password! });
  await page.getByRole("link", { name: "Administration" }).click();
  await expect(
    page.getByRole("heading", { name: "Tableau de bord" }),
  ).toBeVisible();
  await checkPrivatePages(page, adminPaths);
});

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

test("un lien partagé montre l'image et le prix du produit", async ({
  page,
  request,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "identique sur ordinateur");
  const meta = (name: string) =>
    page.locator(`meta[property="${name}"]`).first().getAttribute("content");

  await page.goto("/produits/vendre-sur-whatsapp?origine=test");
  const title = await page.getByRole("heading", { level: 1 }).innerText();
  expect(await meta("og:title")).toContain(title);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/produits\/vendre-sur-whatsapp$/,
  );
  const product = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  );
  expect(product).toMatchObject({
    "@type": "Product",
    name: title,
    offers: { priceCurrency: "XOF" },
  });

  for (const path of ["/produits/vendre-sur-whatsapp", "/", "/aide"]) {
    await page.goto(path);
    const { pathname, search } = new URL((await meta("og:image"))!);
    const image = await request.get(pathname + search);
    expect(image.headers()["content-type"]).toBe("image/png");
    // WhatsApp ignore les images trop lourdes.
    expect((await image.body()).length).toBeLessThan(300_000);
  }
});

test("le plan du site liste les pages publiques seulement", async ({
  request,
}) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/produits/vendre-sur-whatsapp</loc>");
  expect(sitemap).toContain("/categories/creation</loc>");
  expect(sitemap).not.toMatch(/\/(admin|compte|panier|commande)/);

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("/sitemap.xml");
});
