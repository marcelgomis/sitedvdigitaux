-- Commandes et paiements. Seul le serveur écrit, avec la clé secrète.

create type public.order_status as enum
  ('en_attente', 'payee', 'a_verifier', 'echouee', 'expiree', 'remboursee');
create type public.payment_method as enum ('wave', 'orange-money', 'carte');

create table public.orders (
  id uuid primary key,
  reference text not null unique,
  -- Empreinte SHA-256 du jeton d'accès. Le jeton n'est jamais enregistré.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  -- Vide pour un achat sans compte.
  user_id uuid references auth.users (id) on delete set null,
  email text not null check (length(email) <= 254 and email = lower(email)),
  phone text not null check (length(phone) <= 20),
  method public.payment_method not null,
  status public.order_status not null default 'en_attente',
  total integer not null check (total > 0),
  created_at timestamptz not null default now()
);
create index orders_user_id_idx on public.orders (user_id);
create index orders_created_at_idx on public.orders (created_at desc);

create table public.order_items (
  id uuid primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  position smallint not null,
  -- Copiés à l'achat : ils ne suivent pas les changements du catalogue.
  title text not null,
  price integer not null check (price > 0),
  file_type text not null,
  file_size text not null,
  unique (order_id, product_id)
);
create index order_items_product_id_idx on public.order_items (product_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null,
  provider_ref text not null,
  redirect_url text not null,
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  -- Un paiement ne peut servir qu'à une seule commande.
  unique (provider, provider_ref)
);
create index payments_order_id_idx on public.payments (order_id);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;

revoke all on public.orders, public.order_items, public.payments
  from anon, authenticated, service_role;
grant select, insert on public.orders, public.order_items, public.payments
  to service_role;
grant update (status) on public.orders to service_role;
-- token_hash est volontairement absent de cette liste.
grant select (
  id, reference, user_id, email, phone, method, status, total, created_at
) on public.orders to authenticated;
grant select on public.order_items, public.payments to authenticated;

create policy "Un client lit ses commandes" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- La sous-requête passe elle-même par les règles de orders.
create policy "Un client lit les lignes de ses commandes" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

create policy "Les admins lisent les paiements" on public.payments
  for select to authenticated using ((select private.is_admin()));

-- Enregistre commande, lignes et paiement ensemble, ou rien du tout.
create function public.create_order(new_order jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  new_id uuid := (new_order ->> 'id')::uuid;
  item_count integer;
  item_total bigint;
begin
  insert into public.orders
    (id, reference, token_hash, email, phone, method, total, created_at)
  values (
    new_id,
    new_order ->> 'reference',
    new_order ->> 'token_hash',
    new_order ->> 'email',
    new_order ->> 'phone',
    (new_order ->> 'method')::public.payment_method,
    (new_order ->> 'total')::integer,
    (new_order ->> 'created_at')::timestamptz
  );

  insert into public.order_items
    (id, order_id, product_id, position, title, price, file_type, file_size)
  select
    (item ->> 'id')::uuid, new_id, p.id, item_position,
    item ->> 'title', (item ->> 'price')::integer,
    item ->> 'file_type', item ->> 'file_size'
  from jsonb_array_elements(new_order -> 'items')
    with ordinality as items (item, item_position)
  join public.products p on p.slug = item ->> 'slug';

  select count(*), sum(price) into item_count, item_total
  from public.order_items where order_id = new_id;
  if item_count <> jsonb_array_length(new_order -> 'items')
    or item_total is distinct from (new_order ->> 'total')::bigint
  then
    raise exception 'Les lignes ne correspondent pas à la commande';
  end if;

  insert into public.payments
    (order_id, provider, provider_ref, redirect_url, amount)
  values (
    new_id,
    new_order -> 'payment' ->> 'provider',
    new_order -> 'payment' ->> 'provider_ref',
    new_order -> 'payment' ->> 'redirect_url',
    (new_order ->> 'total')::integer
  );
end;
$$;
revoke execute on function public.create_order from public, anon, authenticated;
grant execute on function public.create_order to service_role;
