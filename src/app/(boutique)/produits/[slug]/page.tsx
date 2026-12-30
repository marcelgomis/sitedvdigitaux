import { Check } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/mise-en-page/json-ld";
import { Breadcrumb } from "@/components/mise-en-page/breadcrumb";
import { ProductCover } from "@/components/produit/product-cover";
import { ProductGallery } from "@/components/produit/product-gallery";
import { ProductGrid } from "@/components/produit/product-grid";
import { PurchaseCard, StickyBuyBar } from "@/components/produit/purchase-card";
import { Rating } from "@/components/produit/rating";
import { Card, Panel } from "@/components/ui/panel";
import { catalogue } from "@/lib/data";
import type { Product, Review } from "@/lib/data/types";
import { formatDate } from "@/lib/date";
import { productData } from "@/lib/referencement";

export async function generateStaticParams() {
  const slugs = await catalogue.listProductSlugs();
  // Next.js refuse une liste vide : une boutique sans produit affiche une 404.
  return (slugs.length > 0 ? slugs : ["aucun"]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/produits/[slug]">): Promise<Metadata> {
  const product = await catalogue.getProduct((await params).slug);
  return { title: product?.title, description: product?.summary };
}

export default async function ProductPage({
  params,
}: PageProps<"/produits/[slug]">) {
  const product = await catalogue.getProduct((await params).slug);
  if (!product) notFound();

  const [related, reviews] = await Promise.all([
    catalogue.listRelated(product, 4),
    catalogue.listReviews(product.slug),
  ]);

  return (
    <Panel className="space-y-8">
      <JsonLd data={productData(product, reviews.length > 0)} />
      <div className="space-y-3">
        <Breadcrumb
          items={[
            { href: "/", label: "Accueil" },
            { href: "/produits", label: "Produits" },
          ]}
          current={product.title}
        />
        {/* Sur ordinateur, la carte d'achat reste visible à droite. */}
        <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:grid-rows-[auto_1fr] lg:gap-x-8">
          <div className="min-w-0">
            <ProductGallery
              slides={[
                {
                  label: "Couverture",
                  content: (
                    <ProductCover
                      product={product}
                      className="aspect-auto h-full"
                      sizes="(min-width: 1024px) 50vw, 100vw"
                      priority
                    />
                  ),
                },
                ...(product.outline.length > 0
                  ? [
                      {
                        label: "Sommaire",
                        content: <OutlineSlide product={product} />,
                      },
                    ]
                  : []),
                ...(product.excerpt
                  ? [
                      {
                        label: "Extrait",
                        content: <ExcerptSlide product={product} />,
                      },
                    ]
                  : []),
              ]}
            />
          </div>
          <div className="lg:row-span-2">
            <div className="lg:sticky lg:top-24">
              <PurchaseCard product={product} />
            </div>
          </div>
          <ProductDetails product={product} reviews={reviews} />
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="similaires" className="space-y-4">
          <h2 id="similaires" className="text-2xl font-bold tracking-tight">
            À voir aussi
          </h2>
          <ProductGrid products={related} headingLevel="h3" />
        </section>
      )}
      <StickyBuyBar product={product} />
    </Panel>
  );
}

function OutlineSlide({ product }: { product: Product }) {
  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden bg-canvas p-6 sm:p-10">
      <p className="text-xl font-bold">Au sommaire</p>
      <ol className="space-y-3">
        {product.outline.map((title, index) => (
          <li key={title} className="flex gap-3 sm:text-lg">
            <span className="w-5 font-bold text-brand">{index + 1}</span>
            {title}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ExcerptSlide({ product }: { product: Product }) {
  return (
    <figure className="flex h-full flex-col justify-center gap-4 bg-brand-soft p-6 sm:p-10">
      <blockquote className="text-xl leading-snug font-semibold text-balance sm:text-3xl">
        {product.excerpt}
      </blockquote>
      <figcaption className="text-sm text-ink-muted">
        Extrait de « {product.title} »
      </figcaption>
    </figure>
  );
}

function ProductDetails({
  product,
  reviews,
}: {
  product: Product;
  reviews: Review[];
}) {
  const facts = [
    { label: "Fichier", value: product.file.type },
    { label: "Taille", value: product.file.size },
    { label: "Contenu", value: product.file.content },
    { label: "Langue", value: "Français" },
  ];
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Description</h2>
        {product.description.map((paragraph) => (
          <p key={paragraph} className="max-w-prose text-ink-muted">
            {paragraph}
          </p>
        ))}
      </section>
      {product.highlights.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Ce que vous allez trouver</h2>
          <ul className="space-y-2">
            {product.highlights.map((text) => (
              <li key={text} className="flex gap-3">
                <Check aria-hidden className="size-5 shrink-0 text-digital" />
                {text}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Informations</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {facts.map(({ label, value }) => (
            <div key={label} className="rounded-media bg-canvas p-4">
              <dt className="text-sm text-ink-muted">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section id="avis" className="scroll-mt-36 space-y-3">
        <h2 className="text-xl font-bold">Avis</h2>
        {reviews.length > 0 ? (
          <ul className="space-y-3">
            {reviews.map((review) => (
              <li key={review.createdAt + review.author}>
                <Card className="space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-semibold">{review.author}</p>
                    <Rating average={review.rating} />
                  </div>
                  <p className="wrap-break-word whitespace-pre-line">
                    {review.text}
                  </p>
                  <p className="text-sm text-ink-muted">
                    {formatDate(review.createdAt)}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-muted">
            Aucun avis pour le moment. Seuls les acheteurs peuvent en laisser
            un.
          </p>
        )}
      </section>
    </div>
  );
}
