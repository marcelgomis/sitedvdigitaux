-- Catalogue : rayons, produits et fichiers vendus.
-- Chaque table retire d'abord les droits automatiques de Supabase, puis donne
-- le strict nécessaire. Les droits disent « quelle table », RLS « quelles lignes ».

create extension if not exists unaccent with schema extensions;

-- Schéma non exposé par l'API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.product_format as enum ('ebook', 'formation', 'modele');
create type public.product_status as enum ('brouillon', 'publie', 'archive');
create type public.cover_theme as enum
  ('foret', 'nuit', 'brique', 'ocean', 'prune', 'citron');

-- Administrateurs. Aucun droit pour l'application, même avec la clé secrète :
-- on ajoute un administrateur à la main, dans l'éditeur SQL de Supabase.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated, service_role;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;
revoke execute on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text collate "C" not null unique check (slug ~ '^[a-z0-9-]{1,60}$'),
  name text not null,
  description text not null,
  position smallint not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  -- Tri octet par octet, comme en JavaScript, pour une pagination identique.
  slug text collate "C" not null unique check (slug ~ '^[a-z0-9-]{1,60}$'),
  category_id uuid not null references public.categories (id) on delete restrict,
  status public.product_status not null default 'brouillon',
  published_at date,
  title text not null,
  summary text not null,
  description text[] not null,
  format public.product_format not null,
  -- Montants en FCFA entiers.
  price integer not null check (price > 0),
  compare_at integer,
  rating_average numeric(2, 1) check (rating_average between 1 and 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  -- Présentation du fichier. Le fichier lui-même est dans product_files.
  file_type text not null,
  file_size text not null,
  file_content text not null,
  highlights text[] not null default '{}',
  outline text[] not null default '{}',
  excerpt text not null default '',
  cover_theme public.cover_theme not null,
  cover_title text not null,
  created_at timestamptz not null default now(),
  constraint products_compare_at_check check (compare_at > price),
  constraint products_published_at_check
    check (status <> 'publie' or published_at is not null),
  constraint products_rating_check
    check ((rating_average is null) = (rating_count = 0))
);
create index products_category_id_idx on public.products (category_id);
create index products_published_idx on public.products (published_at desc, slug)
  where status = 'publie';

create table public.product_files (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete restrict,
  version integer not null default 1 check (version > 0),
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now(),
  unique (product_id, version)
);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_files enable row level security;

revoke all on public.categories, public.products, public.product_files
  from anon, authenticated, service_role;
grant select on public.categories, public.products to anon, service_role;
grant select, insert, update, delete
  on public.categories, public.products, public.product_files to authenticated;
grant select on public.product_files to service_role;

create policy "Tout le monde lit les rayons" on public.categories
  for select to anon, authenticated using (true);
create policy "Les admins gèrent les rayons" on public.categories
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Tout le monde lit les produits publiés" on public.products
  for select to anon, authenticated using (status = 'publie');
create policy "Les admins gèrent les produits" on public.products
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Les admins gèrent les fichiers" on public.product_files
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Recherche du catalogue. Une liste vide ou une valeur nulle ne filtre rien.
-- Tous les mots doivent être présents ; accents et majuscules sont ignorés.
-- Le tri et la pagination sont faits par l'appelant.
create function public.search_products(
  words text[] default '{}',
  formats public.product_format[] default '{}',
  category_slugs text[] default '{}',
  max_price integer default null,
  on_sale boolean default false
) returns setof public.products
language sql stable security invoker set search_path = ''
as $$
  select p.*
  from public.products p
  join public.categories c on c.id = p.category_id
  where p.status = 'publie'
    and (cardinality(formats) = 0 or p.format = any (formats))
    and (cardinality(category_slugs) = 0 or c.slug = any (category_slugs))
    and (max_price is null or p.price <= max_price)
    and (not on_sale or p.compare_at is not null)
    and not exists (
      select 1 from unnest(words) as w (word)
      where strpos(
        lower(extensions.unaccent(concat_ws(
          ' ', p.title, p.summary,
          case p.format
            when 'ebook' then 'e-book ebook livre'
            when 'formation' then 'formation video cours'
            when 'modele' then 'modele template'
          end,
          c.name
        ))),
        lower(extensions.unaccent(w.word))
      ) = 0
    );
$$;
revoke execute on function public.search_products from public;
grant execute on function public.search_products to anon, authenticated;
