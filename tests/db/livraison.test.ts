import { beforeAll, describe, expect, it } from "vitest";
import { createDatabase } from "./base";

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [buyer, other, admin] = [id(1), id(2), id(3)];

let database: Awaited<ReturnType<typeof createDatabase>>;
let nextOrder = 100;

/** Commande enregistrée pour de bon, avec un seul produit. */
async function place(userId: string | null = buyer) {
  const order = id((nextOrder += 1));
  const item = id(nextOrder + 10_000);
  await database.db.query("select public.create_order($1::jsonb)", [
    JSON.stringify({
      id: order,
      reference: `CMD-${nextOrder}`,
      token_hash: String(nextOrder).padStart(64, "0"),
      user_id: userId,
      email: "client@example.com",
      phone: "770000000",
      method: "wave",
      total: 3500,
      created_at: new Date().toISOString(),
      items: [
        {
          id: item,
          slug: "budget-de-commerce",
          title: "Budget",
          price: 3500,
          file_type: "XLSX",
          file_size: "1 Mo",
        },
      ],
      payment: {
        provider: "test",
        provider_ref: order,
        redirect_url: "/payer",
      },
    }),
  ]);
  return { order, item };
}

const settle = async (order: string, status: string) => {
  const { rows } = await database.db.query<{ changed: boolean }>(
    "select public.settle_order($1, $2, 'notification') as changed",
    [order, status],
  );
  return rows[0].changed;
};
const statusOf = async (order: string) => {
  const { rows } = await database.db.query<{ status: string }>(
    "select status from public.orders where id = $1",
    [order],
  );
  return rows[0].status;
};
/** Garde les effets, contrairement à database.as. */
async function commitAs(user: string, sql: string, params: unknown[] = []) {
  const { db } = database;
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
      user,
    ]);
    await tx.exec("set local role authenticated");
    return (await tx.query<Record<string, unknown>>(sql, params)).rows;
  });
}
const download = async (item: string) => {
  const { rows } = await database.db.query<{
    d: { result: string; path?: string };
  }>("select public.register_download($1) as d", [item]);
  return rows[0].d;
};

beforeAll(async () => {
  database = await createDatabase();
  await database.db.query(
    `insert into auth.users (id, raw_user_meta_data) values
      ($1, '{"name":"Awa  Marie Diop"}'), ($2, '{"name":"Moussa"}'), ($3, '{}')`,
    [buyer, other, admin],
  );
  await database.db.query("insert into public.admins (user_id) values ($1)", [
    admin,
  ]);
}, 60_000);

const denied = /permission denied/;

describe("règlement d'une commande", () => {
  it("n'a qu'un effet, même si la notification arrive en double", async () => {
    const { order } = await place();
    expect(await settle(order, "payee")).toBe(true);
    expect(await settle(order, "payee")).toBe(false);
    expect(await settle(order, "echouee")).toBe(false);
    expect(await statusOf(order)).toBe("payee");
    const { rows } = await database.db.query(
      "select from_status, to_status, source from public.payment_events where order_id = $1",
      [order],
    );
    expect(rows).toEqual([
      { from_status: "en_attente", to_status: "payee", source: "notification" },
    ]);
  });

  it.each(["echouee", "expiree"])(
    "accepte un paiement tardif sur une commande %s",
    async (status) => {
      const { order } = await place();
      await settle(order, status);
      expect(await settle(order, "payee")).toBe(true);
      expect(await statusOf(order)).toBe("payee");
    },
  );

  it("ne livre jamais seule une commande mise de côté", async () => {
    const { order } = await place();
    await settle(order, "a_verifier");
    expect(await settle(order, "payee")).toBe(false);
    expect(await statusOf(order)).toBe("a_verifier");
  });

  it("refuse un remboursement ou une commande inconnue", async () => {
    const { order } = await place();
    await expect(settle(order, "remboursee")).rejects.toThrow(/État refusé/);
    await expect(settle(id(9), "payee")).rejects.toThrow(/introuvable/);
  });

  it("est réservé au serveur", async () => {
    const sql = `select public.settle_order('${id(9)}', 'payee', 'retour')`;
    await expect(database.as("anon", sql)).rejects.toThrow(denied);
    await expect(database.as("authenticated", sql, [], admin)).rejects.toThrow(
      denied,
    );
    await expect(
      database.as("service_role", "update public.orders set status = 'payee'"),
    ).rejects.toThrow(denied);
  });
});

describe("décision d'un administrateur", () => {
  const decide = (user: string, order: string, status: string) =>
    commitAs(user, "select public.admin_update_order($1, $2) as changed", [
      order,
      status,
    ]);

  it("valide un paiement mis de côté, puis le rembourse", async () => {
    const { order, item } = await place();
    expect(await decide(admin, order, "payee")).toEqual([{ changed: false }]);
    await settle(order, "a_verifier");
    expect(await decide(admin, order, "payee")).toEqual([{ changed: true }]);
    expect((await download(item)).result).toBe("sans-fichier");
    expect(await decide(admin, order, "remboursee")).toEqual([
      { changed: true },
    ]);
    expect((await download(item)).result).toBe("introuvable");
    // Un paiement confirmé en retard ne rouvre pas une commande remboursée.
    expect(await settle(order, "payee")).toBe(false);
    const { rows } = await database.db.query(
      "select count(*)::int as n from public.payment_events where order_id = $1 and actor = $2",
      [order, admin],
    );
    expect(rows).toEqual([{ n: 2 }]);
  });

  it("est refusée à un client", async () => {
    const { order } = await place();
    await settle(order, "a_verifier");
    await expect(decide(buyer, order, "payee")).rejects.toThrow(/Réservé/);
    expect(await statusOf(order)).toBe("a_verifier");
  });
});

describe("reçu", () => {
  it("n'est réservé qu'une fois, et seulement si la commande est payée", async () => {
    const { order } = await place();
    const claim = async () => {
      const { rows } = await database.db.query<{ ok: boolean }>(
        "select public.claim_receipt($1) as ok",
        [order],
      );
      return rows[0].ok;
    };
    expect(await claim()).toBe(false);
    await settle(order, "payee");
    expect([await claim(), await claim()]).toEqual([true, false]);
    // L'envoi a échoué : il est repris après cinq minutes.
    await database.db.query(
      "update public.orders set receipt_claimed_at = now() - interval '6 minutes' where id = $1",
      [order],
    );
    expect(await claim()).toBe(true);
    await database.db.query(
      "update public.orders set receipt_sent_at = now(), receipt_claimed_at = null where id = $1",
      [order],
    );
    expect(await claim()).toBe(false);
  });
});

describe("téléchargement", () => {
  it("livre la dernière version, puis s'arrête au quota", async () => {
    const { order, item } = await place();
    expect((await download(item)).result).toBe("introuvable");
    await settle(order, "payee");
    expect((await download(item)).result).toBe("sans-fichier");
    await database.db.exec(`
      insert into public.product_files
        (product_id, version, storage_path, mime_type, size_bytes)
      select id, v, 'budget/' || v || '.xlsx', 'application/x', 10
      from public.products, generate_series(1, 2) v
      where slug = 'budget-de-commerce'`);
    for (let count = 0; count < 20; count += 1) {
      expect(await download(item)).toEqual({
        result: "ok",
        path: "budget/2.xlsx",
      });
    }
    expect(await download(item)).toEqual({ result: "quota" });
  });
});

describe("avis", () => {
  const submit = (user: string, text = "Très utile pour ma boutique.") =>
    commitAs(
      user,
      "select public.submit_review('budget-de-commerce', 4, $1) as ok",
      [text],
    );
  const rating = async () => {
    const { rows } = await database.db.query(
      `select rating_average::float as average, rating_count as count
       from public.products where slug = 'budget-de-commerce'`,
    );
    return rows[0];
  };

  it("seul un acheteur peut écrire, et rien n'est publié sans accord", async () => {
    const { order } = await place();
    await settle(order, "payee");
    expect(await submit(other)).toEqual([{ ok: false }]);
    expect(await submit(buyer)).toEqual([{ ok: true }]);
    const read = "select author, rating from public.reviews";
    expect(await database.as("anon", read)).toEqual([]);
    expect(await database.as("authenticated", read, [], other)).toEqual([]);

    const publish =
      "update public.reviews set status = 'publie' returning author";
    expect(await commitAs(buyer, publish)).toEqual([]);
    expect(await commitAs(admin, publish)).toEqual([{ author: "Awa D." }]);
    expect(await database.as("anon", read)).toEqual([
      { author: "Awa D.", rating: 4 },
    ]);
    expect(await rating()).toEqual({ average: 4, count: 1 });

    // Un texte modifié repasse en modération et quitte la note.
    await submit(buyer, "Finalement, encore mieux que prévu.");
    expect(await database.as("anon", read)).toEqual([]);
    expect(await rating()).toEqual({ average: null, count: 0 });
  });

  it("ne révèle pas le compte et refuse l'écriture directe", async () => {
    await expect(
      database.as("anon", "select user_id from public.reviews"),
    ).rejects.toThrow(denied);
    await expect(
      database.as(
        "authenticated",
        "insert into public.reviews (rating) values (5)",
        [],
        buyer,
      ),
    ).rejects.toThrow(denied);
    await expect(
      database.as(
        "authenticated",
        "update public.reviews set text = 'Texte changé par un admin'",
        [],
        admin,
      ),
    ).rejects.toThrow(denied);
  });
});

describe("tables internes", () => {
  it.each(["payment_events", "downloads"])(
    "%s n'est lisible que par un administrateur",
    async (table) => {
      const read = `select id from public.${table}`;
      await expect(database.as("anon", read)).rejects.toThrow(denied);
      expect(await database.as("authenticated", read, [], buyer)).toEqual([]);
      expect(
        (await database.as("authenticated", read, [], admin)).length,
      ).toBeGreaterThan(0);
    },
  );

  it("les liens d'accès ne sont lisibles que par le serveur", async () => {
    const read = "select token_hash from public.access_links";
    await expect(database.as("anon", read)).rejects.toThrow(denied);
    await expect(database.as("authenticated", read, [], admin)).rejects.toThrow(
      denied,
    );
    expect(await database.as("service_role", read)).toEqual([]);
  });

  it("le tableau de bord ne montre à un client que ses achats", async () => {
    const read = "select public.dashboard() as d";
    const [mine] = await database.as<{ d: { paid: number } }>(
      "authenticated",
      read,
      [],
      other,
    );
    const [all] = await database.as<{ d: { paid: number; revenue: number } }>(
      "authenticated",
      read,
      [],
      admin,
    );
    expect(mine.d.paid).toBe(0);
    expect(all.d.revenue).toBe(all.d.paid * 3500);
    expect(all.d.paid).toBeGreaterThan(0);
  });
});
