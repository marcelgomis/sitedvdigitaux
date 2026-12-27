import type { NextRequest } from "next/server";
import { z } from "zod";
import { clearMarker, getUser } from "@/lib/auth/session";
import { MAX_ITEMS } from "@/lib/panier/limits";
import { type Client, unwrap } from "@/lib/supabase/clients";

const slugs = z
  .array(z.string().regex(/^[a-z0-9-]{1,60}$/))
  .max(MAX_ITEMS)
  .default([]);
const changeSchema = z.object({ add: slugs, remove: slugs });

/** Ajoute et retire des favoris, puis renvoie la liste du compte. */
export async function POST(request: NextRequest) {
  const parsed = changeSchema.safeParse(
    await request.json().catch(() => undefined),
  );
  if (!parsed.success) {
    return Response.json({ error: "Demande invalide" }, { status: 400 });
  }
  const user = await getUser();
  if (!user) {
    // Session terminée : le navigateur ne doit plus se croire connecté.
    await clearMarker();
    return Response.json({ error: "Non connecté" }, { status: 401 });
  }

  const { client, id } = user;
  const { add, remove } = parsed.data;
  if (add.length > 0) {
    const products = await findProducts(client, add);
    const { error } = await client.from("favorites").upsert(products, {
      onConflict: "user_id,product_id",
      ignoreDuplicates: true,
    });
    if (error) throw new Error(`Supabase : ${error.message}`);
  }
  if (remove.length > 0) {
    const products = await findProducts(client, remove);
    const { error } = await client
      .from("favorites")
      .delete()
      .eq("user_id", id)
      .in(
        "product_id",
        products.map(({ product_id }) => product_id),
      );
    if (error) throw new Error(`Supabase : ${error.message}`);
  }

  const rows = unwrap(
    await client
      .from("favorites")
      .select("product:products!inner(slug)")
      .eq("user_id", id)
      .eq("product.status", "publie")
      .order("created_at", { ascending: false })
      .limit(MAX_ITEMS),
  );
  return Response.json(rows.map(({ product }) => product.slug).reverse(), {
    headers: { "Cache-Control": "no-store" },
  });
}

async function findProducts(client: Client, list: string[]) {
  const rows = unwrap(
    await client.from("products").select("id, slug").in("slug", list),
  );
  // Dans l'ordre où le client les a choisis.
  return rows
    .sort((a, b) => list.indexOf(a.slug) - list.indexOf(b.slug))
    .map(({ id }) => ({ product_id: id }));
}
