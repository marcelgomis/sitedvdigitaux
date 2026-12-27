// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const A = "a".repeat(16);
const B = "b".repeat(16);
let server: string[];
let sent: unknown[];

/** Module neuf à chaque test : il garde l'état de l'onglet. */
async function openTab() {
  vi.resetModules();
  const { useShop } = await import("@/lib/panier/store");
  const sync = await import("@/lib/favoris/sync");
  return { shop: useShop.getState, ...sync };
}
const signedInAs = (marker: string) => {
  document.cookie = `connecte=${marker}`;
};

beforeEach(() => {
  server = [];
  sent = [];
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    const { add = [], remove = [] } = JSON.parse(String(init.body));
    sent.push({ add, remove });
    server = [...new Set([...server, ...add])].filter(
      (slug) => !remove.includes(slug),
    );
    return Response.json(server);
  });
});

afterEach(() => {
  document.cookie = "connecte=; max-age=0";
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("n'envoie rien sans compte", async () => {
  const { shop, syncFavorites, saveFavorite } = await openTab();
  shop().toggleFavorite("un");
  saveFavorite("un", true);
  syncFavorites();
  expect(sent).toEqual([]);
  expect(shop().favorites).toEqual(["un"]);
});

it("fusionne à la première connexion, puis suit le compte", async () => {
  server = ["deux"];
  const { shop, syncFavorites } = await openTab();
  shop().toggleFavorite("un");
  signedInAs(A);
  syncFavorites();
  await vi.waitFor(() => expect(shop().favorites).toEqual(["deux", "un"]));
  expect(shop().favoritesOwner).toBe(A);
});

it("ne remet pas un favori retiré sur un autre appareil", async () => {
  const first = await openTab();
  first.shop().setFavorites(["un", "deux"], A);
  server = ["deux"];
  signedInAs(A);
  first.syncFavorites();
  await vi.waitFor(() => expect(first.shop().favorites).toEqual(["deux"]));
});

it("deux clics rapides gardent le dernier choix", async () => {
  const { shop, syncFavorites, saveFavorite } = await openTab();
  signedInAs(A);
  syncFavorites();
  await vi.waitFor(() => expect(shop().favoritesOwner).toBe(A));
  shop().toggleFavorite("un");
  saveFavorite("un", true);
  shop().toggleFavorite("un");
  saveFavorite("un", false);
  await vi.waitFor(() => expect(sent).toHaveLength(3));
  expect(shop().favorites).toEqual([]);
  expect(server).toEqual([]);
});

it("vide l'appareil à la déconnexion ou au changement de compte", async () => {
  const { shop, syncFavorites } = await openTab();
  shop().setFavorites(["un"], A);
  syncFavorites();
  expect(shop().favorites).toEqual([]);

  shop().setFavorites(["un"], A);
  signedInAs(B);
  syncFavorites();
  await vi.waitFor(() => expect(shop().favoritesOwner).toBe(B));
  expect(shop().favorites).toEqual([]);
  expect(server).toEqual([]);
});
