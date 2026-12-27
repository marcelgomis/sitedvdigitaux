import { beforeAll, describe, expect, it } from "vitest";
import { createDatabase } from "./base";

const clientA = "00000000-0000-4000-8000-00000000000a";
const clientB = "00000000-0000-4000-8000-00000000000b";
const admin = "00000000-0000-4000-8000-00000000000c";
const orderA = "10000000-0000-4000-8000-00000000000a";
const orderB = "10000000-0000-4000-8000-00000000000b";

let database: Awaited<ReturnType<typeof createDatabase>>;

function newOrder(id: string, change: object = {}) {
  const suffix = id.slice(-1);
  return {
    id,
    reference: `CMD-TEST-${suffix}`,
    token_hash: suffix.repeat(64),
    email: "client@example.com",
    phone: "770000000",
    method: "wave",
    total: 6000,
    created_at: "2026-12-26T10:00:00Z",
    items: [
      ["vendre-sur-whatsapp", 2500],
      ["budget-de-commerce", 3500],
    ].map(([slug, price], index) => ({
      id: `2000000${index}-0000-4000-8000-00000000000${suffix}`,
      slug,
      title: "Titre à l'achat",
      price,
      file_type: "PDF",
      file_size: "1 Mo",
    })),
    payment: {
      provider: "simulation",
      provider_ref: `ref-${suffix}`,
      redirect_url: "/payer",
    },
    ...change,
  };
}

const create = "select public.create_order($1::jsonb)";

beforeAll(async () => {
  database = await createDatabase();
  const { db } = database;
  await db.query("insert into auth.users (id) values ($1), ($2), ($3)", [
    clientA,
    clientB,
    admin,
  ]);
  await db.query("insert into public.admins (user_id) values ($1)", [admin]);
  for (const [order, user] of [
    [orderA, clientA],
    [orderB, clientB],
  ]) {
    await db.query(create, [JSON.stringify(newOrder(order))]);
    await db.query("update public.orders set user_id = $1 where id = $2", [
      user,
      order,
    ]);
  }
  await db.exec(`
    insert into public.product_files
      (product_id, storage_path, mime_type, size_bytes)
    select id, slug || '.pdf', 'application/pdf', 1000
    from public.products limit 1;
    update public.products set status = 'brouillon' where slug = 'logos-simples';
    insert into storage.objects (bucket_id, name) values ('fichiers', 'x.pdf');
  `);
}, 60_000);

const denied = /permission denied/;

describe("un visiteur", () => {
  const visitor = (sql: string) => database.as("anon", sql);

  it("lit les produits publiés, pas les brouillons", async () => {
    const rows = await visitor("select slug from public.products");
    expect(rows).toHaveLength(19);
    expect(rows).not.toContainEqual({ slug: "logos-simples" });
    expect(
      await visitor("select * from public.search_products()"),
    ).toHaveLength(19);
  });

  it.each(["orders", "order_items", "payments", "product_files", "admins"])(
    "ne peut pas lire %s",
    async (table) => {
      await expect(visitor(`select 1 from public.${table}`)).rejects.toThrow(
        denied,
      );
    },
  );

  it("ne voit aucun fichier vendu", async () => {
    expect(await visitor("select * from storage.objects")).toEqual([]);
  });

  it.each([
    "update public.products set price = 1",
    "delete from public.products",
    "insert into public.orders select * from public.orders",
    "select public.create_order('{}'::jsonb)",
    "select private.is_admin()",
  ])("ne peut pas exécuter : %s", async (sql) => {
    await expect(visitor(sql)).rejects.toThrow(denied);
  });
});

describe("un client connecté", () => {
  const client = (sql: string, user = clientA) =>
    database.as("authenticated", sql, [], user);

  it("ne lit que ses commandes et leurs lignes", async () => {
    expect(await client("select id from public.orders")).toEqual([
      { id: orderA },
    ]);
    expect(await client("select id from public.orders", clientB)).toEqual([
      { id: orderB },
    ]);
    const items = await client("select order_id from public.order_items");
    expect(items).toEqual([{ order_id: orderA }, { order_id: orderA }]);
  });

  it("ne lit ni l'empreinte du jeton, ni paiements, ni fichiers", async () => {
    await expect(
      client("select token_hash from public.orders"),
    ).rejects.toThrow(denied);
    expect(await client("select id from public.payments")).toEqual([]);
    expect(await client("select id from public.product_files")).toEqual([]);
    expect(await client("select id from storage.objects")).toEqual([]);
  });

  it("ne peut pas marquer sa commande comme payée", async () => {
    await expect(
      client("update public.orders set status = 'payee'"),
    ).rejects.toThrow(denied);
    await expect(client("select public.create_order('{}')")).rejects.toThrow(
      denied,
    );
  });

  it("ne peut ni changer un prix, ni devenir admin", async () => {
    expect(
      await client("update public.products set price = 1 returning id"),
    ).toEqual([]);
    await expect(
      client(`insert into public.admins (user_id) values ('${clientA}')`),
    ).rejects.toThrow(denied);
    await expect(
      client("insert into storage.objects (bucket_id) values ('fichiers')"),
    ).rejects.toThrow(/row-level security/);
  });
});

describe("un administrateur", () => {
  const manage = (sql: string) => database.as("authenticated", sql, [], admin);

  it("lit tout et modifie le catalogue", async () => {
    expect(await manage("select id from public.orders")).toHaveLength(2);
    expect(await manage("select id from public.payments")).toHaveLength(2);
    expect(await manage("select id from public.product_files")).toHaveLength(1);
    expect(await manage("select id from storage.objects")).toHaveLength(1);
    expect(
      await manage("update public.products set price = price returning id"),
    ).toHaveLength(20);
  });

  it("ne peut pas non plus falsifier une commande", async () => {
    await expect(
      manage("update public.orders set status = 'payee'"),
    ).rejects.toThrow(denied);
  });
});

describe("le serveur, avec la clé secrète", () => {
  const server = (sql: string, params: unknown[] = []) =>
    database.as("service_role", sql, params);
  const id = "10000000-0000-4000-8000-00000000000d";
  const place = (change?: object) =>
    server(create, [JSON.stringify(newOrder(id, change))]);

  it("crée une commande et change seulement son état", async () => {
    await expect(place()).resolves.toBeDefined();
    expect(
      await server("update public.orders set status = 'payee' returning id"),
    ).toHaveLength(2);
    await expect(server("update public.orders set total = 1")).rejects.toThrow(
      denied,
    );
    await expect(server("delete from public.orders")).rejects.toThrow(denied);
    await expect(
      server(`insert into public.admins (user_id) values ('${clientA}')`),
    ).rejects.toThrow(denied);
  });

  it("refuse une commande dont les lignes ne donnent pas le total", async () => {
    await expect(place({ total: 5000 })).rejects.toThrow(/correspondent pas/);
    await expect(place({ items: [] })).rejects.toThrow(/correspondent pas/);
  });

  it("refuse un produit inconnu", async () => {
    const [first, second] = newOrder(id).items;
    await expect(
      place({ items: [first, { ...second, slug: "inconnu" }] }),
    ).rejects.toThrow(/correspondent pas/);
  });

  it("refuse qu'un même paiement serve deux fois", async () => {
    const payment = newOrder(orderA).payment;
    await expect(place({ payment })).rejects.toThrow(/payments_provider/);
  });
});

it("aucune table publique n'est sans règles d'accès", async () => {
  const { rows } = await database.db.query(
    `select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r'
       and not relrowsecurity`,
  );
  expect(rows).toEqual([]);
});

it("les fichiers vendus sont dans un espace privé", async () => {
  const { rows } = await database.db.query(
    "select id, public from storage.buckets order by id",
  );
  expect(rows).toEqual([
    { id: "couvertures", public: true },
    { id: "fichiers", public: false },
  ]);
});
