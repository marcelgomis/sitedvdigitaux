import { type Client, unwrap } from "@/lib/supabase/clients";
import type { Database } from "@/lib/supabase/types";
import type { OrderStore, StoredOrder } from "./types";

// « !inner » permet de filtrer les commandes par leur paiement.
const ORDER =
  "*, items:order_items(*, product:products(slug)), payments!inner(provider, provider_ref, redirect_url)";
const DAY = 24 * 60 * 60 * 1000;

type Tables = Database["public"]["Tables"];
type OrderRow = Tables["orders"]["Row"] & {
  items: (Tables["order_items"]["Row"] & { product: { slug: string } })[];
  payments: Pick<
    Tables["payments"]["Row"],
    "provider" | "provider_ref" | "redirect_url"
  >[];
};

function toOrder(row: OrderRow): StoredOrder {
  const [payment] = row.payments;
  return {
    id: row.id,
    reference: row.reference,
    tokenHash: row.token_hash,
    userId: row.user_id,
    email: row.email,
    phone: row.phone,
    method: row.method,
    createdAt: new Date(row.created_at).toISOString(),
    status: row.status,
    total: row.total,
    items: row.items.map((item) => ({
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
  };
}

/** Commandes dans Supabase. Le client doit porter la clé secrète. */
export function createSupabaseStore(client: Client): OrderStore {
  const select = () =>
    client
      .from("orders")
      .select(ORDER)
      .order("position", { referencedTable: "items" });

  /** Pour les écritures sans réponse. */
  async function run(
    request: PromiseLike<{ error: { message: string } | null }>,
  ) {
    const { error } = await request;
    if (error) throw new Error(`Supabase : ${error.message}`);
  }

  async function first(request: ReturnType<typeof select>) {
    const [row] = unwrap(await request.limit(1));
    return row && toOrder(row);
  }

  return {
    async insert(order) {
      await run(
        client.rpc("create_order", {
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
        }),
      );
    },

    async findByTokenHash(tokenHash) {
      const order = await first(select().eq("token_hash", tokenHash));
      if (order) return order;
      const [link] = unwrap(
        await client
          .from("access_links")
          .select("order_id")
          .eq("token_hash", tokenHash)
          .gt("expires_at", new Date().toISOString()),
      );
      return link && first(select().eq("id", link.order_id));
    },

    findByPayment: (provider, providerRef) =>
      first(
        select()
          .eq("payments.provider", provider)
          .eq("payments.provider_ref", providerRef),
      ),

    async settle(id, status, source, details = {}) {
      await run(
        client.rpc("settle_order", {
          target_id: id,
          new_status: status,
          event_source: source,
          event_details: details,
        }),
      );
      return unwrap({ data: await first(select().eq("id", id)), error: null });
    },

    async listToCheck(provider, limit) {
      const recently = new Date(Date.now() - 3 * DAY).toISOString();
      const rows = unwrap(
        await select()
          .eq("payments.provider", provider)
          // Un échec récent peut encore être suivi d'un paiement réussi.
          .or(
            `status.eq.en_attente,and(status.in.(echouee,expiree),created_at.gt.${recently})`,
          )
          .order("last_checked_at", { nullsFirst: true })
          .limit(limit),
      );
      return rows.map(toOrder);
    },

    markChecked: (id) =>
      run(
        client
          .from("orders")
          .update({ last_checked_at: new Date().toISOString() })
          .eq("id", id),
      ),

    async listUnsentReceipts(limit) {
      const rows = unwrap(
        await select()
          .eq("status", "payee")
          .is("receipt_sent_at", null)
          .order("paid_at")
          .limit(limit),
      );
      return rows.map(toOrder);
    },

    claimReceipt: async (id) =>
      unwrap(await client.rpc("claim_receipt", { target_id: id })),

    markReceiptSent: (id) =>
      run(
        client
          .from("orders")
          .update({ receipt_sent_at: new Date().toISOString() })
          .eq("id", id),
      ),

    async listPaidByEmail(email, limit) {
      const rows = unwrap(
        await select()
          .eq("email", email)
          .eq("status", "payee")
          .order("created_at", { ascending: false })
          .limit(limit),
      );
      return rows.map(toOrder);
    },

    addAccessLinks: (links) =>
      run(
        client.from("access_links").insert(
          links.map(({ tokenHash, orderId, expiresAt }) => ({
            token_hash: tokenHash,
            order_id: orderId,
            expires_at: expiresAt,
          })),
        ),
      ),

    removeExpiredLinks: () =>
      run(
        client
          .from("access_links")
          .delete()
          .lt("expires_at", new Date().toISOString()),
      ),
  };
}
