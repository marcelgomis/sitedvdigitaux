import type { NextRequest } from "next/server";
import { liveCatalogue } from "@/lib/data/source";
import { MAX_ITEMS } from "@/lib/panier/limits";

/** Données publiques des produits du panier ou des favoris. */
export async function GET(request: NextRequest) {
  const slugs = (request.nextUrl.searchParams.get("slugs") ?? "")
    .split(",")
    .filter(Boolean);
  if (slugs.length > MAX_ITEMS) {
    return Response.json({ error: "Trop de produits" }, { status: 400 });
  }
  return Response.json(await liveCatalogue.getProducts(slugs), {
    headers: { "Cache-Control": "no-store" },
  });
}
