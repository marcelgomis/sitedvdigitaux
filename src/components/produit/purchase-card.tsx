import { Check, Download } from "lucide-react";
import Link from "next/link";
import { AddToCartButton } from "@/components/panier/cart-buttons";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/panel";
import { Price } from "@/components/ui/price";
import type { Product } from "@/lib/data/types";
import { getPaymentTexts } from "@/lib/paiement/textes";
import { discountPercent, formatFcfa } from "@/lib/prix";
import { formats } from "./formats";
import { Rating } from "./rating";

const getAssurances = () => [
  "Téléchargement dès que le paiement est confirmé",
  `Paiement par ${getPaymentTexts().methods}`,
  "Vos achats restent dans votre compte gratuit",
];

export function PurchaseCard({ product }: { product: Product }) {
  const { price, compareAt, rating, file } = product;
  const discount = discountPercent(price, compareAt);
  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap justify-between gap-2">
        <Badge tone="brand">{formats[product.format].label}</Badge>
        <Badge tone="accent">{file.content}</Badge>
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
          {product.title}
        </h1>
        {rating && (
          <p className="flex items-center gap-2">
            <Rating average={rating.average} />
            <a
              href="#avis"
              className="inline-flex min-h-11 items-center text-ink-muted underline underline-offset-4"
            >
              {rating.count} avis
            </a>
          </p>
        )}
        <p className="text-ink-muted">{product.summary}</p>
      </div>
      <div className="space-y-2 rounded-card bg-panel p-5">
        <Price amount={price} compareAt={compareAt} size="lg" />
        {discount !== null && compareAt && (
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
            <Badge tone="promo">
              <span className="sr-only">Remise : </span>-{discount}%
            </Badge>
            Vous économisez {formatFcfa(compareAt - price)}
          </p>
        )}
      </div>
      <div className="grid gap-3">
        <Link
          href={`/commande?produit=${product.slug}`}
          className={buttonClass("primary", "max-lg:hidden")}
        >
          <Download aria-hidden className="size-5" />
          Acheter
        </Link>
        <AddToCartButton slug={product.slug} />
      </div>
      <ul className="space-y-2 text-sm">
        {getAssurances().map((text) => (
          <li key={text} className="flex gap-2">
            <Check aria-hidden className="size-5 shrink-0 text-digital" />
            {text}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Remplace la barre du bas sur mobile (voir data-barre-achat). */
export function StickyBuyBar({ product }: { product: Product }) {
  return (
    <div
      data-barre-achat
      className="fixed inset-x-0 bottom-0 z-30 bg-canvas px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="flex items-center gap-4 rounded-panel bg-panel p-2 pl-5 shadow-sm">
        <p className="shrink-0">
          <span className="block text-sm text-ink-muted">Prix</span>
          <span className="font-bold whitespace-nowrap">
            {formatFcfa(product.price)}
          </span>
        </p>
        <Link
          href={`/commande?produit=${product.slug}`}
          className={buttonClass("primary", "flex-1")}
        >
          <Download aria-hidden className="size-5" />
          Acheter
        </Link>
      </div>
    </div>
  );
}
