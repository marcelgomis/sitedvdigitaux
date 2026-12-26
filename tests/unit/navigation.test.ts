import { describe, expect, it } from "vitest";
import { visiblePages } from "@/components/produit/pagination";
import { activeHref } from "@/lib/navigation";

describe("activeHref", () => {
  const items = [
    { href: "/" },
    { href: "/compte" },
    { href: "/compte/achats" },
  ];

  it("choisit la rubrique la plus précise", () => {
    expect(activeHref("/", items)).toBe("/");
    expect(activeHref("/compte", items)).toBe("/compte");
    expect(activeHref("/compte/achats", items)).toBe("/compte/achats");
  });

  it("ne confond pas deux adresses proches", () => {
    expect(activeHref("/compte-pro", items)).toBeUndefined();
    expect(activeHref(null, items)).toBeUndefined();
  });
});

describe("visiblePages", () => {
  it("coupe les longues listes", () => {
    expect(visiblePages(1, 4)).toEqual([1, 2, null, 4]);
    expect(visiblePages(5, 9)).toEqual([1, null, 4, 5, 6, null, 9]);
    expect(visiblePages(1, 1)).toEqual([1]);
  });
});
