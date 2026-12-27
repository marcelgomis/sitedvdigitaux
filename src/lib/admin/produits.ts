import "server-only";
import { z } from "zod";
import type { CurrentUser } from "@/lib/auth/session";
import { PRODUCT, toProduct } from "@/lib/data/supabase-catalogue";
import type { Product } from "@/lib/data/types";
import { unwrap } from "@/lib/supabase/clients";
import type { Database } from "@/lib/supabase/types";

export type ProductStatus = Database["public"]["Enums"]["product_status"];

export type AdminProduct = Product & {
  id: string;
  categoryId: string;
  status: ProductStatus;
  /** Du plus récent au plus ancien. Le premier est celui qu'on livre. */
  versions: { version: number; size: number; createdAt: string }[];
};

const ADMIN_PRODUCT = `${PRODUCT}, files:product_files(version, size_bytes, created_at)`;

type Row = Parameters<typeof toProduct>[1] & {
  files: { version: number; size_bytes: number; created_at: string }[];
};

const toAdminProduct = (
  client: CurrentUser["client"],
  row: Row,
): AdminProduct => ({
  ...toProduct(client, row),
  id: row.id,
  categoryId: row.category_id,
  status: row.status,
  versions: row.files
    .map(({ version, size_bytes, created_at }) => ({
      version,
      size: size_bytes,
      createdAt: created_at,
    }))
    .sort((a, b) => b.version - a.version),
});

export async function listAdminProducts({ client }: CurrentUser) {
  const rows = unwrap(
    await client
      .from("products")
      .select(ADMIN_PRODUCT)
      .order("created_at", { ascending: false })
      .order("slug")
      .limit(500),
  );
  return rows.map((row) => toAdminProduct(client, row));
}

export async function getAdminProduct(
  { client }: CurrentUser,
  id: string,
): Promise<AdminProduct | undefined> {
  if (!z.uuid().safeParse(id).success) return undefined;
  const { data, error } = await client
    .from("products")
    .select(ADMIN_PRODUCT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Supabase : ${error.message}`);
  return data ? toAdminProduct(client, data) : undefined;
}

export async function listAdminCategories({ client }: CurrentUser) {
  return unwrap(
    await client.from("categories").select("id, name").order("position"),
  );
}
