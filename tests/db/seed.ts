import type { Category, Product } from "@/lib/data/types";

/** Écrit supabase/seed.sql à partir des produits de démonstration. */
export function buildSeed(categories: Category[], products: Product[]) {
  const json = (value: unknown) =>
    `$donnees$${JSON.stringify(value, null, 1)}$donnees$::jsonb`;
  return `-- Données FICTIVES, pour le développement et les tests. Jamais en production.
-- Fichier généré : modifier src/lib/data/demo*.ts, puis lancer npm run db:seed.

insert into public.categories (slug, name, description, position)
select c ->> 'slug', c ->> 'name', c ->> 'description', n
from jsonb_array_elements(${json(categories)})
  with ordinality as t (c, n)
on conflict (slug) do nothing;

insert into public.products (
  slug, category_id, status, published_at, title, summary, description, format,
  price, compare_at, rating_average, rating_count,
  file_type, file_size, file_content,
  highlights, outline, excerpt, cover_theme, cover_title
)
select
  p ->> 'slug', c.id, 'publie', (p ->> 'publishedAt')::date,
  p ->> 'title', p ->> 'summary',
  array(select jsonb_array_elements_text(p -> 'description')),
  (p ->> 'format')::public.product_format,
  (p ->> 'price')::integer, (p ->> 'compareAt')::integer,
  (p -> 'rating' ->> 'average')::numeric,
  coalesce((p -> 'rating' ->> 'count')::integer, 0),
  p -> 'file' ->> 'type', p -> 'file' ->> 'size', p -> 'file' ->> 'content',
  array(select jsonb_array_elements_text(p -> 'highlights')),
  array(select jsonb_array_elements_text(p -> 'outline')),
  p ->> 'excerpt',
  (p -> 'cover' ->> 'theme')::public.cover_theme, p -> 'cover' ->> 'title'
from jsonb_array_elements(${json(products)}) as t (p)
join public.categories c on c.slug = p ->> 'categorySlug'
on conflict (slug) do nothing;
`;
}
