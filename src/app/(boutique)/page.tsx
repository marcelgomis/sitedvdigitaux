import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ProductCover } from "@/components/produit/product-cover";
import { ProductGrid } from "@/components/produit/product-grid";
import { buttonClass } from "@/components/ui/button";
import { Card, Panel } from "@/components/ui/panel";
import { catalogue } from "@/lib/data";
import { defaultQuery } from "@/lib/data/query";

/** Accueil simple : la vraie landing page est construite en phase 6. */
export default async function HomePage() {
  const categories = await catalogue.listCategories();
  const { products } = await catalogue.listProducts(defaultQuery);
  return (
    <Panel className="space-y-10">
      <Card className="grid items-center gap-6 sm:p-8 md:grid-cols-2">
        <div className="space-y-4">
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            Des guides, formations et modèles prêts à télécharger
          </h1>
          <p className="text-ink-muted">
            Payez avec Wave ou Orange Money, puis récupérez votre fichier sur
            votre téléphone.
          </p>
          <Link href="/produits" className={buttonClass()}>
            Voir les produits
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {products.slice(0, 3).map((product) => (
            <ProductCover key={product.slug} product={product} />
          ))}
        </div>
      </Card>

      <section aria-labelledby="rayons" className="space-y-4">
        <h2 id="rayons" className="text-2xl font-bold tracking-tight">
          Rayons
        </h2>
        <ul className="grid gap-3 md:grid-cols-3">
          {categories.map(({ slug, name, description }) => (
            <li key={slug}>
              <Link
                href={`/categories/${slug}`}
                className="flex h-full items-center justify-between gap-4 rounded-card bg-canvas p-5 hover:bg-line"
              >
                <span>
                  <span className="block font-semibold">{name}</span>
                  <span className="text-sm text-ink-muted">{description}</span>
                </span>
                <ArrowRight
                  aria-hidden
                  className="size-5 shrink-0 text-brand"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="nouveautes" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id="nouveautes" className="text-2xl font-bold tracking-tight">
            Nouveautés
          </h2>
          <Link
            href="/produits"
            className="flex min-h-11 items-center font-semibold text-brand"
          >
            Tout voir
          </Link>
        </div>
        <ProductGrid products={products.slice(0, 4)} headingLevel="h3" />
      </section>
    </Panel>
  );
}
