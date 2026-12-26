import type { Product } from "@/lib/data/types";
import { ProductCard } from "./product-card";

type ProductGridProps = {
  products: Product[];
  favorite?: boolean;
  headingLevel?: "h2" | "h3";
};

export function ProductGrid({ products, ...cardProps }: ProductGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} {...cardProps} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status">
      <span className="sr-only">Chargement des produits</span>
      <div
        aria-hidden
        className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4"
      >
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className="animate-pulse space-y-3 rounded-card bg-canvas p-2 pb-5 sm:p-3 sm:pb-6"
          >
            <div className="aspect-square rounded-media bg-line" />
            <div className="h-4 w-4/5 rounded-full bg-line" />
            <div className="h-4 w-1/2 rounded-full bg-line" />
            <div className="h-6 w-2/3 rounded-full bg-line" />
          </div>
        ))}
      </div>
    </div>
  );
}
