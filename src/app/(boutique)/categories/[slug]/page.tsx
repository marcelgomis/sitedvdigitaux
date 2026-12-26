import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Catalogue } from "@/components/produit/catalogue";
import { categories, findCategory, products } from "@/lib/data/demo";

export function generateStaticParams() {
  return categories.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/categories/[slug]">): Promise<Metadata> {
  return { title: findCategory((await params).slug)?.name };
}

export default async function CategoryPage({
  params,
}: PageProps<"/categories/[slug]">) {
  const category = findCategory((await params).slug);
  if (!category) notFound();
  return (
    <Catalogue
      title={category.name}
      description={category.description}
      products={products.filter((p) => p.categorySlug === category.slug)}
      categories={categories}
      activeCategory={category.slug}
    />
  );
}
