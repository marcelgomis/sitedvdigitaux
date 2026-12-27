import { type Client, unwrap } from "@/lib/supabase/clients";
import type { OrderStore, StoredOrder } from "./types";

const ORDER =
  "*, items:order_items(*, product:products(slug)), payments(provider, provider_ref, redirect_url)";

/** Commandes dans Supabase. Le client doit porter la clé secrète. */
export function createSupabaseStore(client: Client): OrderStore {
  async function find(column: "id" | "token_hash", value: string) {
    const { data, error } = await client
      .from("orders")
      .select(ORDER)
      .eq(column, value)
      .order("position", { referencedTable: "items" })
      .maybeSingle();
    if (error) throw new Error(`Supabase : ${error.message}`);
    if (!data) return undefined;

    const [payment] = data.payments;
    if (!payment) throw new Error("Commande sans paiement");
    return {
      id: data.id,
      reference: data.reference,
      tokenHash: data.token_hash,
      userId: data.user_id,
      email: data.email,
      phone: data.phone,
      method: data.method,
      createdAt: new Date(data.created_at).toISOString(),
      status: data.status,
      total: data.total,
      items: data.items.map((item) => ({
        id: item.id,
        slug: item.product.slug,
        title: item.title,
        price: item.price,
        file: { type: item.file_type, size: item.file_size },
      })),
      payment: {
        provider: payment.provider,
        providerRef: payment.provider_ref,
        redirectUrl: payment.redirect_url,
      },
    } satisfies StoredOrder;
  }

  return {
    async insert(order) {
      const { error } = await client.rpc("create_order", {
        new_order: {
          id: order.id,
          reference: order.reference,
          token_hash: order.tokenHash,
          user_id: order.userId,
          email: order.email,
          phone: order.phone,
          method: order.method,
          total: order.total,
          created_at: order.createdAt,
          items: order.items.map(({ id, slug, title, price, file }) => ({
            id,
            slug,
            title,
            price,
            file_type: file.type,
            file_size: file.size,
          })),
          payment: {
            provider: order.payment.provider,
            provider_ref: order.payment.providerRef,
            redirect_url: order.payment.redirectUrl,
          },
        },
      });
      if (error) throw new Error(`Supabase : ${error.message}`);
    },

    findByTokenHash: (tokenHash) => find("token_hash", tokenHash),

    async settle(id, status) {
      // Le filtre sur l'état rend l'opération sans effet la seconde fois.
      const { error } = await client
        .from("orders")
        .update({ status })
        .eq("id", id)
        .eq("status", "en_attente");
      if (error) throw new Error(`Supabase : ${error.message}`);
      return unwrap({ data: await find("id", id), error: null });
    },
  };
}
