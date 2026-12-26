import "server-only";
import { categories } from "./demo";
import { products } from "./demo-products";
import { createLocalCatalogue } from "./local-catalogue";

/** Source de données du site. Remplacée par Supabase en phase 3. */
export const catalogue = createLocalCatalogue(products, categories);
