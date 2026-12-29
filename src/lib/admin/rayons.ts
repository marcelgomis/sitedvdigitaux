import "server-only";
import { z } from "zod";
import type { CurrentUser } from "@/lib/auth/session";
import { unwrap } from "@/lib/supabase/clients";

export async function listCategoriesWithCounts({ client }: CurrentUser) {
  const rows = unwrap(
    await client
      .from("categories")
      .select("id, slug, name, description, position, products(count)")
      .order("position")
      .order("name"),
  );
  return rows.map(({ products, ...category }) => ({
    ...category,
    productCount: products[0]?.count ?? 0,
  }));
}

export async function getAdminCategory({ client }: CurrentUser, id: string) {
  if (!z.uuid().safeParse(id).success) return undefined;
  const { data, error } = await client
    .from("categories")
    .select("id, slug, name, description, position, products(count)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Supabase : ${error.message}`);
  if (!data) return undefined;
  const { products, ...category } = data;
  return { ...category, productCount: products[0]?.count ?? 0 };
}
