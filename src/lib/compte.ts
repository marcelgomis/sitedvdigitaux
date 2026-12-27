import "server-only";
import { z } from "zod";
import type { CurrentUser } from "@/lib/auth/session";
import type { OrderItem } from "@/lib/commandes/types";
import type { OrderStatus } from "@/lib/data/types";
import { unwrap } from "@/lib/supabase/clients";
import type { Database } from "@/lib/supabase/types";

export type MyOrder = {
  reference: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  items: OrderItem[];
};

const ITEM = "id, title, price, file_type, file_size, product:products(slug)";

type ItemRow = {
  id: string;
  title: string;
  price: number;
  file_type: string;
  file_size: string;
  /** Vide si le produit n'est plus en vente : l'achat reste valable. */
  product: { slug: string } | null;
};

const toItem = (row: ItemRow): OrderItem => ({
  id: row.id,
  slug: row.product?.slug ?? "fichier",
  title: row.title,
  price: row.price,
  file: { type: row.file_type, size: row.file_size },
});

/*
 * Le filtre sur user_id s'ajoute aux règles d'accès : un administrateur a le
 * droit de lire toutes les commandes, mais ici il ne veut que les siennes.
 */

export async function listMyOrders({
  client,
  id,
}: CurrentUser): Promise<MyOrder[]> {
  const rows = unwrap(
    await client
      .from("orders")
      .select(
        `reference, status, total, created_at, items:order_items(${ITEM})`,
      )
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .order("position", { referencedTable: "items" })
      .limit(100),
  );
  return rows.map(({ created_at, items, ...order }) => ({
    ...order,
    createdAt: created_at,
    items: items.map(toItem),
  }));
}

/** Article d'une commande payée du client, pour le téléchargement. */
export async function findMyDownload(
  { client, id }: CurrentUser,
  itemId: string,
): Promise<OrderItem | undefined> {
  if (!z.uuid().safeParse(itemId).success) return undefined;
  const { data, error } = await client
    .from("order_items")
    .select(`${ITEM}, order:orders!inner(status, user_id)`)
    .eq("id", itemId)
    .eq("order.user_id", id)
    .eq("order.status", "payee")
    .maybeSingle();
  if (error) throw new Error(`Supabase : ${error.message}`);
  return data ? toItem(data) : undefined;
}

export type MyReview = {
  slug: string;
  rating: number;
  text: string;
  status: Database["public"]["Enums"]["review_status"];
};

export async function listMyReviews({
  client,
}: CurrentUser): Promise<MyReview[]> {
  const rows = unwrap(await client.rpc("my_reviews"));
  return rows.map(({ product_slug, ...review }) => ({
    ...review,
    slug: product_slug,
  }));
}

export async function getMyProfile({ client, id }: CurrentUser) {
  return unwrap(
    await client
      .from("profiles")
      .select("name, phone")
      .eq("user_id", id)
      .single(),
  );
}
