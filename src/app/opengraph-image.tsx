import { shareImage, shareImageSize } from "@/lib/image-partage";
import { getPaymentTexts } from "@/lib/paiement/textes";
import { site } from "@/lib/site";

export const alt = `${site.name} : ${site.description}`;
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    title: "Des guides, formations et modèles prêts à télécharger",
    caption: `Paiement ${getPaymentTexts().methods}`,
  });
}
