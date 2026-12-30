import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CataloguePage } from "@/components/produit/catalogue-page";
import { catalogue } from "@/lib/data";

export async function generateStaticParams() {
  const categories = await catalogue.listCategories();
  // Next.js refuse une liste vide : une boutique sans rayon affiche une 404.
  if (categories.length === 0) return [{ slug: "aucun" }];
  return categories.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const category = await catalogue.getCategory((await params).slug);
  return { title: category?.name, description: category?.description };
}

export default async function CategoryPage({
  params,
  searchParams,
}: PageProps<"/categories/[slug]">) {
  const category = await catalogue.getCategory((await params).slug);
  if (!category) notFound();
  return (
    <CataloguePage
      title={category.name}
      description={category.description}
      categories={await catalogue.listCategories()}
      activeCategory={category.slug}
      searchParams={searchParams}
    />
  );
}
