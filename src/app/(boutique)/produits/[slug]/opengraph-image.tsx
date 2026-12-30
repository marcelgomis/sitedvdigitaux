import { notFound } from "next/navigation";
import { coverColors } from "@/components/produit/product-cover";
import { formats } from "@/components/produit/formats";
import { catalogue } from "@/lib/data";
import { shareImage, shareImageSize } from "@/lib/image-partage";
import { formatFcfa } from "@/lib/prix";

export const alt = "Titre, format et prix du produit";
export const size = shareImageSize;
export const contentType = "image/png";

export default async function Image({ params }: PageProps<"/produits/[slug]">) {
  const product = await catalogue.getProduct((await params).slug);
  if (!product) notFound();
  return shareImage({
    title: product.title,
    caption: `${formats[product.format].label}, ${formatFcfa(product.price)}`,
    cover: {
      title: product.cover.title,
      ...coverColors[product.cover.theme],
    },
  });
}
