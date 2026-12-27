-- Paiement, livraison, avis et administration.

-- 1. Commandes : suivi du règlement et du reçu.
alter table public.orders
  add column paid_at timestamptz,
  add column last_checked_at timestamptz,
  add column receipt_claimed_at timestamptz,
  add column receipt_sent_at timestamptz;
-- Les commandes déjà payées ne doivent pas recevoir de reçu en retard.
update public.orders set paid_at = created_at, receipt_sent_at = now()
where status in ('payee', 'remboursee');
alter table public.orders add constraint orders_paid_at_check
  check (status <> 'payee' or paid_at is not null);
create index orders_email_idx on public.orders (email);
create index orders_to_check_idx on public.orders (last_checked_at nulls first)
  where status in ('en_attente', 'echouee', 'expiree');
create index orders_receipt_idx on public.orders (paid_at)
  where status = 'payee' and receipt_sent_at is null;

-- L'état ne change plus que par les fonctions ci-dessous.
revoke update (status) on public.orders from service_role;
grant update (last_checked_at, receipt_sent_at) on public.orders to service_role;
grant select (paid_at, receipt_sent_at) on public.orders to authenticated;

-- Historique : chaque changement d'état, son origine et ce qui a été constaté.
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status not null,
  to_status public.order_status not null,
  source text not null
    check (source in ('notification', 'retour', 'rapprochement', 'admin')),
  details jsonb not null default '{}',
  actor uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default clock_timestamp()
);
create index payment_events_order_id_idx on public.payment_events (order_id);
create index payment_events_actor_idx on public.payment_events (actor);

-- Enregistre le résultat d'un paiement vérifié auprès du prestataire.
-- La commande est verrouillée : deux appels simultanés n'ont qu'un effet.
-- Un paiement tardif reste accepté après un échec ou une expiration.
create function public.settle_order(
  target_id uuid,
  new_status public.order_status,
  event_source text,
  event_details jsonb default '{}'
) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  previous public.order_status;
begin
  select status into previous from public.orders
  where id = target_id for update;
  if not found then
    raise exception 'Commande introuvable';
  end if;
  if new_status not in ('payee', 'a_verifier', 'echouee', 'expiree') then
    raise exception 'État refusé : %', new_status;
  end if;
  if not (
    previous = 'en_attente'
    or (previous in ('echouee', 'expiree')
      and new_status in ('payee', 'a_verifier'))
  ) then
    return false;
  end if;

  update public.orders set
    status = new_status,
    paid_at = case when new_status = 'payee' then now() end
  where id = target_id;
  insert into public.payment_events
    (order_id, from_status, to_status, source, details)
  values (target_id, previous, new_status, event_source, event_details);
  return true;
end;
$$;
revoke execute on function public.settle_order from public, anon, authenticated;
grant execute on function public.settle_order to service_role;

-- Décision d'un administrateur : valider un paiement mis de côté, ou noter un
-- remboursement déjà fait chez le prestataire. Rembourser ferme les fichiers.
create function public.admin_update_order(
  target_id uuid, new_status public.order_status
) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  previous public.order_status;
begin
  if not private.is_admin() then
    raise exception 'Réservé aux administrateurs' using errcode = '42501';
  end if;
  select status into previous from public.orders
  where id = target_id for update;
  if not found then
    raise exception 'Commande introuvable';
  end if;
  if not (
    (previous = 'a_verifier' and new_status in ('payee', 'remboursee'))
    or (previous = 'payee' and new_status = 'remboursee')
  ) then
    return false;
  end if;

  update public.orders set
    status = new_status, paid_at = coalesce(paid_at, now())
  where id = target_id;
  insert into public.payment_events
    (order_id, from_status, to_status, source, actor)
  values (target_id, previous, new_status, 'admin', (select auth.uid()));
  return true;
end;
$$;
revoke execute on function public.admin_update_order
  from public, anon, service_role;
grant execute on function public.admin_update_order to authenticated;

-- Réserve l'envoi du reçu pendant cinq minutes. Si l'envoi échoue, la tâche de
-- rapprochement pourra le reprendre ensuite.
create function public.claim_receipt(target_id uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.orders set receipt_claimed_at = now()
  where id = target_id
    and status = 'payee'
    and receipt_sent_at is null
    and (receipt_claimed_at is null
      or receipt_claimed_at < now() - interval '5 minutes');
  return found;
end;
$$;
revoke execute on function public.claim_receipt from public, anon, authenticated;
grant execute on function public.claim_receipt to service_role;

-- 2. Liens d'accès envoyés par e-mail. Seule l'empreinte est enregistrée.
create table public.access_links (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  order_id uuid not null references public.orders (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index access_links_order_id_idx on public.access_links (order_id);
create index access_links_expires_at_idx on public.access_links (expires_at);

-- 3. Téléchargements : journal et quota.
create table public.downloads (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null
    references public.order_items (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index downloads_item_idx
  on public.downloads (order_item_id, created_at desc);

-- Vérifie la commande et le quota, note la demande et rend l'emplacement de la
-- dernière version du fichier. L'appelant a déjà vérifié à qui est l'achat.
create function public.register_download(target_item uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  bought_product uuid;
  file_path text;
begin
  select i.product_id into bought_product
  from public.order_items i
  join public.orders o on o.id = i.order_id
  where i.id = target_item and o.status = 'payee'
  for update of i;
  if not found then
    return jsonb_build_object('result', 'introuvable');
  end if;

  select storage_path into file_path from public.product_files
  where product_id = bought_product order by version desc limit 1;
  if not found then
    return jsonb_build_object('result', 'sans-fichier');
  end if;

  if (
    select count(*) >= 20 from public.downloads
    where order_item_id = target_item
      and created_at > now() - interval '24 hours'
  ) then
    return jsonb_build_object('result', 'quota');
  end if;

  insert into public.downloads (order_item_id) values (target_item);
  return jsonb_build_object('result', 'ok', 'path', file_path);
end;
$$;
revoke execute on function public.register_download
  from public, anon, authenticated;
grant execute on function public.register_download to service_role;

-- 4. Avis des acheteurs, publiés après modération.
create type public.review_status as enum ('en_attente', 'publie', 'refuse');
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Prénom et initiale, copiés du profil.
  author text not null,
  rating smallint not null check (rating between 1 and 5),
  text text not null check (length(text) between 10 and 1000),
  status public.review_status not null default 'en_attente',
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index reviews_user_id_idx on public.reviews (user_id);
create index reviews_pending_idx on public.reviews (created_at)
  where status = 'en_attente';

-- Seul un acheteur dont la commande est payée peut écrire. Un avis modifié
-- repasse en modération.
create function public.submit_review(
  product_slug text, new_rating integer, new_text text
) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  buyer uuid := (select auth.uid());
  target_product uuid;
  full_name text;
begin
  select p.id into target_product
  from public.products p
  join public.order_items i on i.product_id = p.id
  join public.orders o on o.id = i.order_id
  where p.slug = product_slug and o.user_id = buyer and o.status = 'payee'
  limit 1;
  if not found then
    return false;
  end if;

  select btrim(regexp_replace(name, '\s+', ' ', 'g')) into full_name
  from public.profiles where user_id = buyer;
  insert into public.reviews (product_id, user_id, author, rating, text)
  values (
    target_product, buyer,
    case
      when coalesce(full_name, '') = '' then 'Client'
      when strpos(full_name, ' ') = 0 then full_name
      else split_part(full_name, ' ', 1) || ' '
        || upper(left(split_part(full_name, ' ', -1), 1)) || '.'
    end,
    new_rating, btrim(new_text)
  )
  on conflict (product_id, user_id) do update set
    author = excluded.author, rating = excluded.rating, text = excluded.text,
    status = 'en_attente', created_at = now();
  return true;
end;
$$;
revoke execute on function public.submit_review from public, anon, service_role;
grant execute on function public.submit_review to authenticated;

-- Les avis du client connecté, quel que soit leur état.
create function public.my_reviews()
returns table (
  product_slug text, rating smallint, text text, status public.review_status
)
language sql stable security definer set search_path = ''
as $$
  select p.slug, r.rating, r.text, r.status
  from public.reviews r join public.products p on p.id = r.product_id
  where r.user_id = (select auth.uid());
$$;
revoke execute on function public.my_reviews from public, anon, service_role;
grant execute on function public.my_reviews to authenticated;

-- La note d'un produit vient toujours de ses avis publiés.
create function private.refresh_rating() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  target uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p set
    rating_average = r.average, rating_count = r.total
  from (
    select round(avg(rating), 1) as average, count(*) as total
    from public.reviews where product_id = target and status = 'publie'
  ) r
  where p.id = target;
  return null;
end;
$$;
revoke execute on function private.refresh_rating() from public;
create trigger refresh_rating
  after update of status, rating or delete on public.reviews
  for each row execute function private.refresh_rating();

-- 5. Couverture d'un produit, dans l'espace public « couvertures ».
alter table public.products add column cover_path text;

-- 6. Chiffres du tableau de bord. Les règles d'accès s'appliquent : un client
-- qui appellerait cette fonction ne compterait que ses propres commandes.
create function public.dashboard(days integer default 7) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with paid as (
    select id, total from public.orders
    where status = 'payee' and paid_at >= now() - make_interval(days => days)
  )
  select jsonb_build_object(
    'revenue', (select coalesce(sum(total), 0) from paid),
    'paid', (select count(*) from paid),
    'to_verify',
      (select count(*) from public.orders where status = 'a_verifier'),
    'published',
      (select count(*) from public.products where status = 'publie'),
    'sales', (
      select coalesce(jsonb_agg(s order by s.count desc, s.title), '[]')
      from (
        select p.title, count(*) as count
        from paid
        join public.order_items i on i.order_id = paid.id
        join public.products p on p.id = i.product_id
        group by p.id, p.title
        order by count(*) desc, p.title limit 8
      ) s
    )
  );
$$;
revoke execute on function public.dashboard from public, anon, service_role;
grant execute on function public.dashboard to authenticated;

-- 7. Droits et règles d'accès des nouvelles tables.
alter table public.payment_events enable row level security;
alter table public.access_links enable row level security;
alter table public.downloads enable row level security;
alter table public.reviews enable row level security;
revoke all on public.payment_events, public.access_links, public.downloads,
  public.reviews from anon, authenticated, service_role;

grant select, insert, delete on public.access_links to service_role;

grant select on public.payment_events, public.downloads to authenticated;
create policy "Les admins lisent l'historique" on public.payment_events
  for select to authenticated using ((select private.is_admin()));
create policy "Les admins lisent les téléchargements" on public.downloads
  for select to authenticated using ((select private.is_admin()));

-- user_id est volontairement absent : un avis ne révèle pas son compte.
grant select (id, product_id, author, rating, text, status, created_at)
  on public.reviews to anon, authenticated;
grant update (status) on public.reviews to authenticated;
create policy "Tout le monde lit les avis publiés" on public.reviews
  for select to anon, authenticated using (status = 'publie');
create policy "Les admins lisent tous les avis" on public.reviews
  for select to authenticated using ((select private.is_admin()));
create policy "Les admins modèrent les avis" on public.reviews
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
