import type { MetadataRoute } from "next";
import { catalogue } from "@/lib/data";
import { absoluteUrl } from "@/lib/referencement";

const pages = [
  "/",
  "/produits",
  "/aide",
  "/contact",
  "/conditions-de-vente",
  "/remboursements",
  "/confidentialite",
  "/mentions-legales",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, slugs] = await Promise.all([
    catalogue.listCategories(),
    catalogue.listProductSlugs(),
  ]);
  return [
    ...pages,
    ...categories.map(({ slug }) => `/categories/${slug}`),
    ...slugs.map((slug) => `/produits/${slug}`),
  ].map((path) => ({ url: absoluteUrl(path) }));
}
