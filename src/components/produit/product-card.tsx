import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import type { Product } from "@/lib/data/types";
import { discountPercent } from "@/lib/prix";
import { FavoriteButton } from "./favorite-button";
import { formats } from "./formats";
import { ProductCover } from "./product-cover";
import { Rating } from "./rating";

type ProductCardProps = {
  product: Product;
  favorite?: boolean;
  headingLevel?: "h2" | "h3";
};

export function ProductCard({
  product,
  favorite,
  headingLevel: Heading = "h2",
}: ProductCardProps) {
  const discount = discountPercent(product.price, product.compareAt);
  const { label, icon: Icon } = formats[product.format];
  return (
    <article className="relative flex h-full flex-col rounded-card bg-canvas p-2 sm:p-3">
      <ProductCover product={product} />
      {discount !== null && (
        <Badge tone="promo" className="absolute top-4 left-4 px-2.5">
          <span className="sr-only">Remise : </span>-{discount}%
        </Badge>
      )}
      <FavoriteButton
        title={product.title}
        defaultFavorite={favorite}
        className="absolute top-2.5 right-2.5 z-10 sm:top-3.5 sm:right-3.5"
      />
      <div className="flex flex-1 flex-col gap-2 px-1.5 pt-3 pb-2">
        <Heading className="leading-snug font-semibold">
          {/* Toute la carte est cliquable grâce au calque du lien. */}
          <Link
            href={`/produits/${product.slug}`}
            className="line-clamp-3 after:absolute after:inset-0 after:rounded-card"
          >
            {product.title}
          </Link>
        </Heading>
        <Badge tone="digital" className="mt-auto self-start px-2.5">
          <Icon aria-hidden className="size-4" />
          {label}
        </Badge>
        <Price amount={product.price} compareAt={product.compareAt} />
        <div className="flex flex-wrap justify-between gap-x-2 text-sm text-ink-muted">
          <span>{product.file.content}</span>
          {product.rating && <Rating average={product.rating.average} />}
        </div>
      </div>
    </article>
  );
}
