// @vitest-environment jsdom
import { beforeEach, expect, it } from "vitest";
import { MAX_ITEMS } from "@/lib/panier/limits";
import { useShop } from "@/lib/panier/store";

const KEY = "boutique-v1";

beforeEach(() => {
  useShop.setState({ cart: [], favorites: [] });
  localStorage.clear();
});

async function loadFrom(saved: string) {
  localStorage.setItem(KEY, saved);
  await useShop.persist.rehydrate();
  return useShop.getState();
}

it("n'ajoute un produit qu'une fois et le garde en mémoire", () => {
  useShop.getState().addToCart("a");
  useShop.getState().addToCart("a");
  expect(useShop.getState().cart).toEqual(["a"]);
  expect(localStorage.getItem(KEY)).toContain('"cart":["a"]');
});

it("limite la taille du panier", () => {
  for (let i = 0; i < MAX_ITEMS + 5; i++) useShop.getState().addToCart(`p${i}`);
  expect(useShop.getState().cart).toHaveLength(MAX_ITEMS);
});

it("ajoute puis retire un favori", () => {
  useShop.getState().toggleFavorite("a");
  expect(useShop.getState().favorites).toEqual(["a"]);
  useShop.getState().toggleFavorite("a");
  expect(useShop.getState().favorites).toEqual([]);
});

it("résiste à un contenu abîmé", async () => {
  const saved = (state: unknown) => JSON.stringify({ state, version: 0 });
  expect((await loadFrom(saved({ cart: "x", favorites: ["b"] }))).cart).toEqual(
    [],
  );
  expect(useShop.getState().favorites).toEqual(["b"]);
  expect((await loadFrom(saved(null))).cart).toEqual([]);
});
