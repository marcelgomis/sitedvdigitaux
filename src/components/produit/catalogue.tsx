import { ArrowDownWideNarrow, ChevronDown, Zap } from "lucide-react";
import Link from "next/link";
import { Card, Panel } from "@/components/ui/panel";
import { cn } from "@/lib/cn";
import type { Category, Product } from "@/lib/data/types";
import { FiltersDialog, FiltersForm } from "./filters";
import { ProductGrid } from "./product-grid";

type CatalogueProps = {
  title: string;
  description: string;
  products: Product[];
  categories: Category[];
  /** Rayon affiché, absent pour le catalogue complet. */
  activeCategory?: string;
};

const sorts = [
  { value: "recents", label: "Plus récents" },
  { value: "notes", label: "Mieux notés" },
  { value: "prix-asc", label: "Prix croissant" },
  { value: "prix-desc", label: "Prix décroissant" },
];

export function Catalogue({
  title,
  description,
  products,
  categories,
  activeCategory,
}: CatalogueProps) {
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

      <div className="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-8">
        <aside aria-label="Filtres" className="hidden lg:block">
          <FiltersForm categories={categories} />
        </aside>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <FiltersDialog categories={categories} />
            <label className="relative flex min-h-12 min-w-0 flex-1 items-center rounded-full bg-canvas sm:flex-none">
              <span className="sr-only">Trier par</span>
              <ArrowDownWideNarrow
                aria-hidden
                className="pointer-events-none absolute left-4 size-5"
              />
              <select
                defaultValue="recents"
                className="min-h-12 w-full appearance-none rounded-full bg-transparent pr-11 pl-12 text-base font-semibold"
              >
                {sorts.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden
                className="pointer-events-none absolute right-4 size-5"
              />
            </label>
          </div>
          <p className="text-ink-muted">
            {products.length} produit{products.length > 1 && "s"} disponible
            {products.length > 1 && "s"}
          </p>
          <ProductGrid products={products} />
        </div>
      </div>
    </Panel>
  );
}
