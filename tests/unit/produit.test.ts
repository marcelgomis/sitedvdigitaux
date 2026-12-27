import { describe, expect, it } from "vitest";
import { orderFilterSchema } from "@/lib/admin/commandes";
import { formatSize } from "@/lib/taille";
import {
  acceptedTypes,
  productSchema,
  readFileType,
  slugify,
} from "@/lib/validation/produit";

const product = {
  title: "Mon guide",
  summary: "Un résumé.",
  description: "Premier paragraphe.\r\n\r\nSecond paragraphe.",
  format: "ebook",
  category: "3f0f4c1e-7a4b-4d6e-9a55-2f3f0b1c2d3e",
  price: "2500",
  compareAt: "",
  fileContent: "48 pages",
  highlights: "Un\n\n  Deux  ",
  outline: "",
  excerpt: "",
  coverTheme: "nuit",
  coverTitle: "Guide",
};

describe("productSchema", () => {
  it("découpe les paragraphes et les listes", () => {
    expect(productSchema.parse(product)).toMatchObject({
      description: ["Premier paragraphe.", "Second paragraphe."],
      price: 2500,
      compareAt: null,
      highlights: ["Un", "Deux"],
      outline: [],
    });
  });

  it.each([
    [{ price: "0" }, "price"],
    [{ price: "12.5" }, "price"],
    [{ price: "gratuit" }, "price"],
    [{ compareAt: "2500" }, "compareAt"],
    [{ title: "  " }, "title"],
    [{ category: "autre" }, "category"],
  ])("refuse %o", (change, field) => {
    const result = productSchema.safeParse({ ...product, ...change });
    expect(result.error?.issues[0].path).toEqual([field]);
  });
});

it("slugify crée une adresse simple et de 60 caractères au plus", () => {
  expect(slugify("  L’Été à Dakar : 10 œuvres !")).toBe(
    "l-ete-a-dakar-10-oeuvres",
  );
  expect(slugify("🎉")).toBe("");
  expect(slugify(`${"a".repeat(59)} b`)).toBe("a".repeat(59));
});

describe("fichiers envoyés", () => {
  it("lit le type dans l'extension", () => {
    expect(readFileType("fichier", "Pack.ZIP")).toEqual({
      extension: "zip",
      mimeType: "application/zip",
    });
    expect(acceptedTypes("couverture")).toContain(".webp");
  });

  it.each([
    ["couverture", "logo.svg"],
    ["fichier", "virus.pdf.exe"],
    ["fichier", "sans-extension"],
    ["fichier", "piege.constructor"],
  ] as const)("refuse pour %s : %s", (kind, name) => {
    expect(readFileType(kind, name)).toBeUndefined();
  });

  it("écrit une taille lisible", () => {
    expect(formatSize(850 * 1024)).toBe("850\u00a0Ko");
    expect(formatSize(12.4 * 1024 * 1024)).toBe("12,4\u00a0Mo");
    expect(formatSize(10)).toBe("0,1\u00a0Ko");
  });
});

it("les filtres de commandes ignorent une valeur inattendue", () => {
  expect(orderFilterSchema.parse({ etat: "x", q: "a),b", page: "-1" })).toEqual(
    { etat: undefined, q: "", page: 1 },
  );
  expect(orderFilterSchema.parse({ q: " CMD-1 " }).q).toBe("CMD-1");
});
