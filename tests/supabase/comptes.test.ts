import { createHash, randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSupabaseStore } from "@/lib/commandes/supabase-store";
import { findMyDownload, listMyOrders } from "@/lib/compte";
import { getSupabaseConfig } from "@/lib/env";
import { createServerClient } from "@/lib/supabase/clients";

/** Vrais comptes, supprimés à la fin. */
const config = getSupabaseConfig()!;
const server = createServerClient(config.url, config.secretKey);
const store = createSupabaseStore(server);

async function createCustomer() {
  const email = `test-${randomBytes(6).toString("hex")}@example.com`;
  const password = randomBytes(12).toString("base64url");
  const { data, error } = await server.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: "Test" },
  });
  if (error) throw error;
  const client = createServerClient(config.url, config.publishableKey);
  const session = await client.auth.signInWithPassword({ email, password });
  if (session.error) throw session.error;
  return { id: data.user.id, email, client };
}

async function placeOrder(email: string, userId: string | null) {
  const item = randomUUID();
  await store.insert({
    id: randomUUID(),
    reference: `CMD-TEST-${randomBytes(4).toString("hex").toUpperCase()}`,
    tokenHash: createHash("sha256").update(item).digest("hex"),
    userId,
    email,
    phone: "770000000",
    method: "wave",
    createdAt: new Date().toISOString(),
    status: "en_attente",
    total: 3500,
    items: [
      {
        id: item,
        slug: "budget-de-commerce",
        title: "Budget",
        price: 3500,
        file: { type: "XLSX", size: "1 Mo" },
      },
    ],
    payment: { provider: "test", providerRef: item, redirectUrl: "/payer" },
  });
  const tokenHash = createHash("sha256").update(item).digest("hex");
  const { id } = (await store.findByTokenHash(tokenHash))!;
  return { id, item };
}

let a: Awaited<ReturnType<typeof createCustomer>>;
let b: typeof a;
beforeAll(async () => {
  [a, b] = await Promise.all([createCustomer(), createCustomer()]);
}, 30_000);
afterAll(async () => {
  await Promise.all(
    [a, b].map((user) => user && server.auth.admin.deleteUser(user.id)),
  );
});

describe("achats", () => {
  it("un achat n'est visible et livré qu'à son client, une fois payé", async () => {
    const order = await placeOrder("autre@example.com", a.id);
    expect(await listMyOrders(a)).toHaveLength(1);
    expect(await listMyOrders(b)).toEqual([]);
    expect(await findMyDownload(a, order.item)).toBeUndefined();

    await store.settle(order.id, "payee", "retour");
    expect(await findMyDownload(a, order.item)).toMatchObject({
      slug: "budget-de-commerce",
    });
    expect(await findMyDownload(b, order.item)).toBeUndefined();
    expect(await findMyDownload(a, "pas-un-identifiant")).toBeUndefined();
  });

  it("un achat sans compte rejoint le compte de la même adresse", async () => {
    await placeOrder(b.email, null);
    expect((await a.client.rpc("claim_orders")).data).toBe(0);
    expect((await b.client.rpc("claim_orders")).data).toBe(1);
    expect(await listMyOrders(b)).toHaveLength(1);
  });
});

describe("droits d'un client", () => {
  it("il ne voit que son profil et n'est pas administrateur", async () => {
    const { data } = await a.client.from("profiles").select("user_id, name");
    expect(data).toEqual([{ user_id: a.id, name: "Test" }]);
    expect((await a.client.rpc("is_admin")).data).toBe(false);
  });

  it("il ne remet pas à zéro les limites d'essais", async () => {
    const { error } = await a.client.rpc("hit_rate_limit", {
      limit_key: "0".repeat(64),
      max_hits: 1,
      window_seconds: 1,
    });
    expect(error?.code).toBe("42501");
  });
});

it("le serveur bloque au-delà de la limite", async () => {
  const hit = async () => {
    const { data, error } = await server.rpc("hit_rate_limit", {
      limit_key: randomKey,
      max_hits: 2,
      window_seconds: 60,
    });
    if (error) throw error;
    return data;
  };
  const randomKey = randomBytes(32).toString("hex");
  expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]);
});
