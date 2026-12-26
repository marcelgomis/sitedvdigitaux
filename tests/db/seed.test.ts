import { expect, it } from "vitest";
import { categories } from "@/lib/data/demo";
import { products } from "@/lib/data/demo-products";
import { buildSeed } from "./seed";

it("supabase/seed.sql suit les produits de démonstration", async () => {
  await expect(buildSeed(categories, products)).toMatchFileSnapshot(
    "../../supabase/seed.sql",
  );
});
