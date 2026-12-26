import { SearchX, Zap } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import { Card, Panel } from "@/components/ui/panel";
import { cn } from "@/lib/cn";
import { catalogue } from "@/lib/data";
import {
  catalogueHref,
  hasFilters,
  parseProductQuery,
  type RawParams,
} from "@/lib/data/query";
import type { Category } from "@/lib/data/types";
import { FiltersDialog, FiltersForm } from "./filters";
import { Pagination } from "./pagination";
import { ProductGrid, ProductGridSkeleton } from "./product-grid";
import { SortSelect } from "./sort-select";

type CataloguePageProps = {
  title: string;
  description: string;
  categories: Category[];
  /** Rayon affiché, absent pour le catalogue complet. */
  activeCategory?: string;
  searchParams: Promise<RawParams>;
};

export function CataloguePage({
  title,
  description,
  categories,
  activeCategory,
  searchParams,
}: CataloguePageProps) {
  const chips = [
    { href: "/produits", label: "Tous", slug: undefined },
    ...categories.map(({ slug, name }) => ({
      href: `/categories/${slug}`,
      label: name,
      slug,
    })),
  ];

  return (
    <Panel className="space-y-5">
      <Card className="space-y-3">
        <p className="flex items-center gap-3 font-semibold text-accent">
          <span className="grid size-10 place-items-center rounded-full bg-accent-soft">
            <Zap aria-hidden className="size-5" />
          </span>
          Rayon digital
        </p>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="max-w-prose text-ink-muted">{description}</p>
      </Card>

      <nav aria-label="Rayons">
        <ul className="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-1">
          {chips.map(({ href, label, slug }) => (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={slug === activeCategory ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center rounded-full px-5 font-semibold",
                  slug === activeCategory
                    ? "bg-brand text-white"
                    : "bg-canvas hover:bg-line",
                )}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Suspense fallback={<ProductGridSkeleton />}>
        <Results
          categories={categories}
          activeCategory={activeCategory}
          searchParams={searchParams}
        />
      </Suspense>
    </Panel>
  );
}

async function Results({
  categories,
  activeCategory,
  searchParams,
}: Pick<CataloguePageProps, "categories" | "activeCategory" | "searchParams">) {
  const basePath = activeCategory
    ? `/categories/${activeCategory}`
    : "/produits";
  const parsed = parseProductQuery(await searchParams);
  // Dans un rayon, l'adresse de la page décide : « rayon » est ignoré.
  const query = activeCategory ? { ...parsed, categories: [] } : parsed;
  const { products, total, page, pageCount } = await catalogue.listProducts(
    activeCategory ? { ...query, categories: [activeCategory] } : query,
  );
  const filters = {
    basePath,
    query,
    categories: activeCategory ? [] : categories,
  };
  const plural = total > 1 ? "s" : "";

  return (
    <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8">
      <aside aria-label="Filtres" className="hidden lg:block">
        <FiltersForm {...filters} />
      </aside>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <FiltersDialog {...filters} />
          <SortSelect basePath={basePath} query={query} />
        </div>
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
          <p role="status" className="text-ink-muted">
            {query.search
              ? `${total} résultat${plural} pour « ${query.search} »`
              : `${total} produit${plural} disponible${plural}`}
          </p>
          {hasFilters(query) && total > 0 && (
            <Link
              href={basePath}
              className="inline-flex min-h-11 items-center font-semibold text-brand"
            >
              Tout effacer
            </Link>
          )}
        </div>
        {total === 0 ? (
          <EmptyState
            icon={SearchX}
            title="Aucun produit trouvé"
            description="Essayez un mot plus court ou retirez un filtre."
            action={{ href: basePath, label: "Tout effacer" }}
          />
        ) : (
          <ProductGrid products={products} />
        )}
        <Pagination
          page={page}
          pageCount={pageCount}
          hrefFor={(target) =>
            catalogueHref(basePath, { ...query, page: target })
          }
        />
      </div>
    </div>
  );
}
