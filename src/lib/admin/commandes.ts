import "server-only";
import { z } from "zod";
import type { CurrentUser } from "@/lib/auth/session";
import { type OrderStatus, orderStatuses } from "@/lib/data/types";
import type { PaymentMethod } from "@/lib/paiement/types";
import { unwrap } from "@/lib/supabase/clients";

export const ORDERS_PER_PAGE = 30;

export type OrderRow = {
  reference: string;
  email: string;
  createdAt: string;
  status: OrderStatus;
  method: PaymentMethod;
  total: number;
  titles: string[];
};

export type OrderFilter = {
  status?: OrderStatus;
  search: string;
  page: number;
};

export const orderFilterSchema = z.object({
  etat: z.enum(orderStatuses).optional().catch(undefined),
  // Rien d'autre que ce qu'une référence ou une adresse peut contenir.
  q: z
    .string()
    .trim()
    .max(254)
    .regex(/^[\w.@+-]*$/)
    .catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

const ORDER_ROW =
  "reference, email, created_at, status, method, total, items:order_items(title)";

export async function listOrders(
  { client }: CurrentUser,
  { status, search, page }: OrderFilter,
): Promise<{ orders: OrderRow[]; hasNext: boolean }> {
  const from = (page - 1) * ORDERS_PER_PAGE;
  let request = client
    .from("orders")
    .select(ORDER_ROW)
    .order("created_at", { ascending: false })
    // Une ligne de plus que la page, pour savoir s'il y a une suite.
    .range(from, from + ORDERS_PER_PAGE);
  if (status) request = request.eq("status", status);
  if (search) {
    const pattern = `%${search.replace(/[_%]/g, "\\$&")}%`;
    request = request.ilike(
      search.includes("@") ? "email" : "reference",
      pattern,
    );
  }
  const rows = unwrap(await request);
  return {
    hasNext: rows.length > ORDERS_PER_PAGE,
    orders: rows
      .slice(0, ORDERS_PER_PAGE)
      .map(({ created_at, items, ...order }) => ({
        ...order,
        createdAt: created_at,
        titles: items.map(({ title }) => title),
      })),
  };
}

export async function getOrderDetails(
  { client }: CurrentUser,
  reference: string,
) {
  const { data, error } = await client
    .from("orders")
    .select(
      `id, reference, email, phone, created_at, paid_at, receipt_sent_at,
       status, method, total,
       items:order_items(id, title, price, downloads(count)),
       payments(provider, provider_ref),
       events:payment_events(id, from_status, to_status, source, details, created_at)`,
    )
    .eq("reference", reference)
    .order("position", { referencedTable: "items" })
    .order("created_at", { referencedTable: "events" })
    .maybeSingle();
  if (error) throw new Error(`Supabase : ${error.message}`);
  return data;
}

const dashboardSchema = z.object({
  revenue: z.number(),
  paid: z.number(),
  to_verify: z.number(),
  published: z.number(),
  sales: z.array(z.object({ title: z.string(), count: z.number() })),
});

export async function getDashboard({ client }: CurrentUser, days: number) {
  return dashboardSchema.parse(unwrap(await client.rpc("dashboard", { days })));
}
