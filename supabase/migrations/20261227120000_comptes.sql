-- Comptes clients : profils, favoris, limites d'essais, achats rattachés.

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (length(name) <= 80),
  phone text not null default '' check (length(phone) <= 20),
  created_at timestamptz not null default now()
);

create table public.favorites (
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  -- clock_timestamp garde l'ordre des favoris ajoutés en une seule requête.
  created_at timestamptz not null default clock_timestamp(),
  primary key (user_id, product_id)
);
create index favorites_product_id_idx on public.favorites (product_id);

-- Compteurs d'essais. « key » est une empreinte : ni e-mail, ni adresse IP.
create table public.rate_limits (
  key text primary key check (length(key) = 64),
  hits integer not null,
  expires_at timestamptz not null
);
create index rate_limits_expires_at_idx on public.rate_limits (expires_at);

alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.rate_limits enable row level security;
revoke all on public.profiles, public.favorites, public.rate_limits
  from anon, authenticated, service_role;

grant select on public.profiles to authenticated;
grant update (name, phone) on public.profiles to authenticated;
create policy "Un client lit son profil" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Un client modifie son profil" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, delete on public.favorites to authenticated;
-- user_id est absent de cette liste : il vient toujours de la session.
grant insert (product_id) on public.favorites to authenticated;
create policy "Un client gère ses favoris" on public.favorites
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Crée le profil en même temps que le compte.
create function private.create_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (user_id, name)
  values (
    new.id, left(btrim(coalesce(new.raw_user_meta_data ->> 'name', '')), 80)
  );
  return new;
end;
$$;
revoke execute on function private.create_profile() from public;
create trigger create_profile after insert on auth.users
  for each row execute function private.create_profile();

insert into public.profiles (user_id) select id from auth.users;

-- L'utilisateur connecté est-il administrateur ? Ne dit rien sur les autres.
create function public.is_admin() returns boolean
language sql stable security invoker set search_path = ''
as $$ select private.is_admin(); $$;
revoke execute on function public.is_admin() from public, anon, service_role;
grant execute on function public.is_admin() to authenticated;

-- Rattache les achats faits sans compte. L'adresse vient du compte lui-même et
-- doit être confirmée : personne ne récupère les achats d'un autre.
create index orders_guest_email_idx on public.orders (email)
  where user_id is null;
create function public.claim_orders() returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  claimed integer;
begin
  update public.orders o set user_id = u.id
  from auth.users u
  where u.id = (select auth.uid())
    and u.email_confirmed_at is not null
    and o.user_id is null
    and o.email = lower(u.email);
  get diagnostics claimed = row_count;
  return claimed;
end;
$$;
revoke execute on function public.claim_orders()
  from public, anon, service_role;
grant execute on function public.claim_orders() to authenticated;

-- Compte un essai. Répond faux quand la limite est dépassée.
create function public.hit_rate_limit(
  limit_key text, max_hits integer, window_seconds integer
) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  current_hits integer;
begin
  delete from public.rate_limits
  where expires_at <= now() and key <> limit_key;
  insert into public.rate_limits as r (key, hits, expires_at)
  values (limit_key, 1, now() + make_interval(secs => window_seconds))
  on conflict (key) do update set
    hits = case when r.expires_at <= now() then 1 else r.hits + 1 end,
    expires_at = case
      when r.expires_at <= now() then excluded.expires_at else r.expires_at
    end
  returning hits into current_hits;
  return current_hits <= max_hits;
end;
$$;
revoke execute on function public.hit_rate_limit
  from public, anon, authenticated;
grant execute on function public.hit_rate_limit to service_role;

-- Même fonction qu'avant, avec en plus le client connecté (user_id).
create or replace function public.create_order(new_order jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  new_id uuid := (new_order ->> 'id')::uuid;
  item_count integer;
  item_total bigint;
begin
  insert into public.orders
    (id, reference, token_hash, user_id, email, phone, method, total, created_at)
  values (
    new_id,
    new_order ->> 'reference',
    new_order ->> 'token_hash',
    (new_order ->> 'user_id')::uuid,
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
