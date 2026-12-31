import { beforeAll, describe, expect, it } from "vitest";
import { createDatabase } from "./base";

const clientA = "00000000-0000-4000-8000-00000000000a";
const clientB = "00000000-0000-4000-8000-00000000000b";
const clientC = "00000000-0000-4000-8000-00000000000c";
const admin = "00000000-0000-4000-8000-00000000000d";
const denied = /permission denied/;

let database: Awaited<ReturnType<typeof createDatabase>>;
const client = (sql: string, user = clientA) =>
  database.as("authenticated", sql, [], user);

beforeAll(async () => {
  database = await createDatabase();
  await database.db.exec(`
    insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
    values
      ('${clientA}', 'A@example.com', now(), '{"name": "  Awa  "}'),
      ('${clientB}', 'b@example.com', now(), null),
      ('${clientC}', 'c@example.com', now(), '{"name": "${"x".repeat(200)}"}'),
      ('${admin}', 'admin@example.com', now(), '{}');
    insert into public.admins (user_id) values ('${admin}');
    insert into public.favorites (user_id, product_id)
    select '${clientB}', id from public.products limit 2;
  `);
}, 60_000);

describe("profils", () => {
  it("naissent avec le compte, nom nettoyé et coupé", async () => {
    const { rows } = await database.db.query(
      "select length(name) as size from public.profiles order by user_id",
    );
    expect(rows).toEqual([{ size: 3 }, { size: 0 }, { size: 80 }, { size: 0 }]);
  });

  it("un client ne voit et ne change que le sien", async () => {
    expect(await client("select name from public.profiles")).toEqual([
      { name: "Awa" },
    ]);
    expect(
      await client("update public.profiles set name = 'Z' returning user_id"),
    ).toEqual([{ user_id: clientA }]);
    await expect(
      client(`update public.profiles set user_id = '${clientB}'`),
    ).rejects.toThrow(denied);
    await expect(client("delete from public.profiles")).rejects.toThrow(denied);
  });
});

describe("favoris", () => {
  it("un client ne voit et ne retire que les siens", async () => {
    expect(await client("select * from public.favorites")).toEqual([]);
    expect(
      await client("delete from public.favorites returning product_id"),
    ).toEqual([]);
    expect(
      await client("select * from public.favorites", clientB),
    ).toHaveLength(2);
  });

  it("un favori ajouté appartient toujours à la session", async () => {
    expect(
      await client(`insert into public.favorites (product_id)
        select id from public.products limit 1 returning user_id`),
    ).toEqual([{ user_id: clientA }]);
    await expect(
      client(`insert into public.favorites (user_id, product_id)
        select '${clientB}', id from public.products limit 1`),
    ).rejects.toThrow(denied);
  });
});

it("seul un administrateur est reconnu comme tel", async () => {
  const sql = "select public.is_admin() as yes";
  expect(await client(sql)).toEqual([{ yes: false }]);
  expect(await client(sql, admin)).toEqual([{ yes: true }]);
});

describe("limites d'essais", () => {
  const key = "a".repeat(64);
  const hits = (times: number) =>
    database.as<{ ok: boolean }>(
      "service_role",
      `select public.hit_rate_limit('${key}', 2, 60) as ok
       from generate_series(1, ${times})`,
    );

  it("bloque au-delà du maximum", async () => {
    expect((await hits(3)).map(({ ok }) => ok)).toEqual([true, true, false]);
  });

  it("repart de zéro après le délai et oublie les anciens essais", async () => {
    await database.db.exec(`insert into public.rate_limits values
      ('${key}', 9, now() - interval '1 second'),
      ('${"b".repeat(64)}', 9, now() - interval '1 second')`);
    expect(await hits(1)).toEqual([{ ok: true }]);
    await database.db.query("select public.hit_rate_limit($1, 2, 60)", [key]);
    const { rows } = await database.db.query(
      "select hits from public.rate_limits",
    );
    expect(rows).toEqual([{ hits: 1 }]);
  });
});

it.each([
  "select * from public.profiles",
  "select * from public.favorites",
  "select * from public.rate_limits",
  "select public.is_admin()",
  "select public.hit_rate_limit('x', 1, 1)",
])("un visiteur ne peut pas exécuter : %s", async (sql) => {
  await expect(database.as("anon", sql)).rejects.toThrow(denied);
});

it("un client ne touche pas aux limites d'essais", async () => {
  await expect(client("select * from public.rate_limits")).rejects.toThrow(
    denied,
  );
  await expect(
    client("select public.hit_rate_limit('x', 1, 1)"),
  ).rejects.toThrow(denied);
});
