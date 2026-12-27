import { type Client, unwrap } from "@/lib/supabase/clients";
import type { Database } from "@/lib/supabase/types";
import type { Catalogue } from "./catalogue";
import { toWords } from "./local-catalogue";
import { PAGE_SIZE, type ProductQuery, type Sort } from "./query";
import type { Product } from "./types";

export const PRODUCT = "*, category:categories!inner(slug)";
/** Code de PostgREST quand la page demandée est au-delà de la dernière. */
const OUT_OF_RANGE = "PGRST103";

type ProductRow = Database["public"]["Tables"]["products"]["Row"] & {
  category: { slug: string };
};

export function toProduct(client: Client, row: ProductRow): Product {
  return {
    slug: row.slug,
    // La base refuse un produit publié sans date.
    publishedAt: row.published_at ?? "",
    title: row.title,
    summary: row.summary,
    description: row.description,
    format: row.format,
    categorySlug: row.category.slug,
    price: row.price,
    compareAt: row.compare_at ?? undefined,
    rating:
      row.rating_average === null
        ? undefined
        : { average: row.rating_average, count: row.rating_count },
    file: {
      type: row.file_type,
      size: row.file_size,
      content: row.file_content,
    },
    highlights: row.highlights,
    outline: row.outline,
    excerpt: row.excerpt,
    cover: {
      theme: row.cover_theme,
      title: row.cover_title,
      image: row.cover_path
        ? client.storage.from("couvertures").getPublicUrl(row.cover_path).data
            .publicUrl
        : undefined,
    },
  };
}

const orders: Record<
  Sort,
  {
    column: "published_at" | "rating_average" | "rating_count" | "price";
    ascending: boolean;
  }[]
> = {
  recents: [{ column: "published_at", ascending: false }],
  notes: [
    { column: "rating_average", ascending: false },
    { column: "rating_count", ascending: false },
  ],
  "prix-asc": [{ column: "price", ascending: true }],
  "prix-desc": [{ column: "price", ascending: false }],
};

/** Catalogue lu avec la clé publique : les règles d'accès cachent les brouillons. */
export function createSupabaseCatalogue(client: Client): Catalogue {
  function search(query: ProductQuery, head = false) {
    return client.rpc(
      "search_products",
      {
        words: toWords(query.search),
        formats: query.formats,
        category_slugs: query.categories,
        max_price: query.maxPrice,
        on_sale: query.onSale,
      },
      { count: "exact", head },
    );
  }

  async function fetchPage(query: ProductQuery, page: number) {
    let request = search(query).select(PRODUCT);
    for (const { column, ascending } of orders[query.sort]) {
      request = request.order(column, { ascending, nullsFirst: false });
    }
    // Le slug départage les égalités, pour une pagination stable.
    return request
      .order("slug")
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  }

  return {
    async listProducts(query) {
      let page = query.page;
      let result = await fetchPage(query, page);
      if (result.error?.code === OUT_OF_RANGE) {
        const { count, error } = await search(query, true);
        if (error) throw new Error(`Supabase : ${error.message}`);
        page = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
        result = await fetchPage(query, page);
      }
      const products = unwrap(result).map((row) => toProduct(client, row));
      const total = result.count ?? products.length;
      return {
        products,
        total,
        page,
        pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      };
    },

    async getProduct(slug) {
      return (await this.getProducts([slug]))[0];
    },

    async getProducts(slugs) {
      const wanted = [...new Set(slugs)];
      if (wanted.length === 0) return [];
      const products = unwrap(
        await client.from("products").select(PRODUCT).in("slug", wanted),
      ).map((row) => toProduct(client, row));
      return wanted.flatMap(
        (slug) => products.find((product) => product.slug === slug) ?? [],
      );
    },

    async listProductSlugs() {
      return unwrap(
        await client
          .from("products")
          .select("slug")
          .order("published_at", { ascending: false })
          .order("slug"),
      ).map(({ slug }) => slug);
    },

    async listRelated(product, limit) {
      const others = () =>
        client
          .from("products")
          .select(PRODUCT)
          .neq("slug", product.slug)
          .order("published_at", { ascending: false })
          .order("slug")
          .limit(limit);
      const [same, different] = await Promise.all([
        others().eq("category.slug", product.categorySlug),
        others().neq("category.slug", product.categorySlug),
      ]);
      return [...unwrap(same), ...unwrap(different)]
        .slice(0, limit)
        .map((row) => toProduct(client, row));
    },

    async listReviews(slug) {
      const rows = unwrap(
        await client
          .from("reviews")
          .select("author, rating, text, created_at, products!inner(slug)")
          .eq("products.slug", slug)
          .order("created_at", { ascending: false })
          .limit(50),
      );
      return rows.map(({ author, rating, text, created_at }) => ({
        author,
        rating,
        text,
        createdAt: created_at,
      }));
    },

    async listCategories() {
      return unwrap(
        await client
          .from("categories")
          .select("slug, name, description")
          .order("position"),
      );
    },

    async getCategory(slug) {
      return (await this.listCategories()).find(
        (category) => category.slug === slug,
      );
    },
  };
}
