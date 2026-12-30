/** Tables sauvegardées. Les compteurs d'essais (rate_limits) se refont seuls. */
export const tables = [
  "auth.users",
  "auth.identities",
  "public.admins",
  "public.profiles",
  "public.categories",
  "public.products",
  "public.product_files",
  "public.favorites",
  "public.reviews",
  "public.orders",
  "public.order_items",
  "public.payments",
  "public.payment_events",
  "public.access_links",
  "public.downloads",
];

const quote = (text) => `'${text.replaceAll("'", "''")}'`;

/** Lit toutes les tables en une seule fois : elles vont donc bien ensemble. */
export const backupQuery = `select jsonb_build_object(
  'complet', (select rolsuper or rolbypassrls from pg_catalog.pg_roles
    where rolname = current_user),
${tables
  .map(
    (table) =>
      `  ${quote(table)}, (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from ${table} t)`,
  )
  .join(",\n")}
) as sauvegarde`;

/**
 * Fichier SQL qui remet les données dans une base neuve, où seules les
 * migrations sont passées. Une seule instruction : l'outil Supabase n'en
 * accepte qu'une, et une erreur n'enregistre alors aucune ligne.
 */
export function restoreSql(backup) {
  // Sans ce droit, les règles d'accès cacheraient des lignes sans prévenir.
  if (backup.complet !== true) {
    throw new Error(
      "Lecture incomplète : ce rôle ne voit pas toutes les lignes",
    );
  }
  const data = quote(JSON.stringify(backup));
  // Ce repère ferme le programme : il ne doit pas exister dans les données.
  let tag = "$restauration$";
  while (data.includes(tag)) tag = tag.replace(/\$$/, "_$");
  return `do ${tag}
declare
  sauvegarde constant jsonb := ${data};
  cible text;
  colonnes text;
begin
  if exists (select from public.products) or exists (select from public.orders)
    or exists (select from auth.users) then
    raise exception 'Cette base contient déjà des données : rien n''a été restauré';
  end if;
  -- Les déclencheurs ont déjà agi sur ces données : ils ne recommencent pas.
  -- Supabase permet ce réglage avec SET, mais le refuse avec set_config().
  set local session_replication_role = replica;
  foreach cible in array array[${tables.map(quote).join(", ")}] loop
    -- Une colonne ajoutée depuis la sauvegarde garde sa valeur par défaut.
    select string_agg(quote_ident(attname), ', ') into colonnes
    from pg_catalog.pg_attribute
    where attrelid = cible::regclass and attnum > 0 and not attisdropped
      and attgenerated = '' and sauvegarde -> cible -> 0 ? attname::text;
    continue when colonnes is null;
    execute format(
      'insert into %s (%s) select %s from jsonb_populate_recordset(null::%s, $1)',
      cible, colonnes, colonnes, cible
    ) using sauvegarde -> cible;
  end loop;
end ${tag};
`;
}
