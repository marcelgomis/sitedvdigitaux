import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";

/*
 * Ce que Supabase fournit d'office et dont les migrations dépendent. Les droits
 * automatiques sont volontairement larges, comme sur un ancien projet : les
 * tests prouvent ainsi que les migrations les retirent bien.
 */
const supabaseBase = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema extensions;
  create schema auth;
  create schema storage;
  grant usage on schema public, extensions, auth, storage
    to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public
    grant execute on functions to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key, email text, email_confirmed_at timestamptz,
    raw_user_meta_data jsonb
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create table storage.buckets (
    id text primary key, name text not null, public boolean,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id), name text
  );
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated, service_role;
`;

export type Role = "anon" | "authenticated" | "service_role";

/** Postgres embarqué, avec les vraies migrations et les données de départ. */
export async function createDatabase({ seed = true } = {}) {
  const db = await PGlite.create({ extensions: { unaccent } });
  await db.exec(supabaseBase);
  for (const file of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync(`supabase/migrations/${file}`, "utf8"));
  }
  if (seed) await db.exec(readFileSync("supabase/seed.sql", "utf8"));

  /** Exécute une requête avec les droits d'un rôle, puis annule tout. */
  async function as<T = Record<string, unknown>>(
    role: Role,
    sql: string,
    params: unknown[] = [],
    userId = "",
  ): Promise<T[]> {
    let rows: T[] = [];
    await db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
        userId,
      ]);
      await tx.exec(`set local role ${role}`);
      rows = (await tx.query<T>(sql, params)).rows;
      await tx.rollback();
    });
    return rows;
  }

  return { db, as };
}
