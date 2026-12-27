import "server-only";
import { getSupabaseConfig } from "@/lib/env";
import { createServerClient } from "@/lib/supabase/clients";
import type { Catalogue } from "./catalogue";
import { categories, reviews } from "./demo";
import { products } from "./demo-products";
import { createLocalCatalogue } from "./local-catalogue";
import { createSupabaseCatalogue } from "./supabase-catalogue";

const config = getSupabaseConfig();

/**
 * Catalogue du moment, sans cache. À utiliser dès qu'un prix engage le client :
 * panier et paiement. Sans Supabase configuré, les produits de démonstration.
 */
export const liveCatalogue: Catalogue = config
  ? createSupabaseCatalogue(
      createServerClient(config.url, config.publishableKey),
    )
  : createLocalCatalogue(products, categories, reviews);
