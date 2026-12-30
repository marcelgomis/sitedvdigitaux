import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, it } from "vitest";
import {
  backupQuery,
  restoreSql,
  tables,
} from "../../scripts/sauvegarde-sql.mjs";
import { createDatabase } from "./base";

/** Ce que Supabase a en plus dans ses comptes, et qui complique la copie. */
const accountDetails = `
  alter table auth.users
    add column encrypted_password text,
    add column confirmed_at timestamptz
      generated always as (email_confirmed_at) stored;
  create table auth.identities (
    id uuid primary key, user_id uuid references auth.users (id),
    identity_data jsonb,
    email text generated always as (lower(identity_data ->> 'email')) stored
  );
`;

let db: PGlite;
let restored: PGlite;
beforeAll(async () => {
  [db, restored] = await Promise.all(
    [true, false].map(async (seed) => {
      const { db } = await createDatabase({ seed });
      await db.exec(accountDetails);
      return db;
    }),
  );
}, 40_000);

const read = async (db: PGlite) =>
  (await db.query<{ sauvegarde: Record<string, unknown[]> }>(backupQuery))
    .rows[0].sauvegarde;

it("n'oublie aucune table", async () => {
  const { rows } = await db.query<{ name: string }>(
    "select 'public.' || tablename as name from pg_tables where schemaname = 'public'",
  );
  const expected = rows
    .map(({ name }) => name)
    .filter((name) => name !== "public.rate_limits");
  expect(tables.filter((name) => name.startsWith("public.")).sort()).toEqual(
    expected.sort(),
  );
});

it("une base neuve retrouve comptes, commandes et téléchargements", async () => {
  const client = "00000000-0000-4000-8000-000000000001";
  const order = "00000000-0000-4000-8000-0000000000aa";
  const item = "00000000-0000-4000-8000-0000000000bb";
  await db.exec(`
    insert into auth.users
      (id, email, email_confirmed_at, raw_user_meta_data, encrypted_password)
    values ('${client}', 'awa@example.com', '2026-12-01T10:00:00.123456Z',
      '{"name": "Awa N''Diaye $restauration$"}', '$2a$10$empreinte');
    insert into auth.identities (id, user_id, identity_data)
    values (gen_random_uuid(), '${client}', '{"email": "Awa@example.com"}');
    insert into public.admins (user_id) values ('${client}');
    insert into public.product_files
      (product_id, version, storage_path, mime_type, size_bytes)
    select id, 1, id || '/fichier.pdf', 'application/pdf', 5000000000
    from public.products where slug = 'budget-de-commerce';
    select public.create_order(jsonb_build_object(
      'id', '${order}', 'reference', 'CMD-SAUVEGAR',
      'token_hash', '${"a".repeat(64)}', 'user_id', '${client}',
      'email', 'awa@example.com', 'phone', '770000000', 'method', 'wave',
      'total', price, 'created_at', now(),
      'items', jsonb_build_array(jsonb_build_object(
        'id', '${item}', 'slug', slug, 'title', title, 'price', price,
        'file_type', file_type, 'file_size', file_size)),
      'payment', jsonb_build_object('provider', 'paydunya',
        'provider_ref', 'ref-1', 'redirect_url', 'https://exemple.sn')))
    from public.products where slug = 'budget-de-commerce';
    select public.settle_order('${order}', 'payee', 'notification', '{}');
  `);
  const before = await read(db);

  await restored.exec(restoreSql(before));
  expect(await read(restored)).toEqual(before);
  expect(before["public.orders"]).toHaveLength(1);
  expect(before["public.payment_events"]).toHaveLength(1);

  // La boutique fonctionne : le client peut encore télécharger son achat.
  const { rows } = await restored.query<{ answer: unknown }>(
    `select public.register_download('${item}') as answer`,
  );
  expect(rows[0].answer).toMatchObject({ result: "ok" });
  // Les déclencheurs sont de nouveau actifs.
  await restored.exec(`
    insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
    values (gen_random_uuid(), 'moussa@example.com', now(), '{"name": "Moussa"}')
  `);
  expect((await read(restored))["public.profiles"]).toHaveLength(2);

  // Jamais par-dessus des données existantes.
  await expect(restored.exec(restoreSql(before))).rejects.toThrow(
    /contient déjà des données/,
  );
});

it("refuse une lecture incomplète", () => {
  expect(() => restoreSql({ complet: false })).toThrow(/incomplète/);
});
