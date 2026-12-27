import "server-only";
import type { CurrentUser } from "@/lib/auth/session";
import { unwrap } from "@/lib/supabase/clients";

/** Avis à modérer d'abord, puis les derniers traités. */
export async function listAdminReviews({ client }: CurrentUser) {
  const select = () =>
    client
      .from("reviews")
      .select(
        "id, author, rating, text, status, created_at, product:products(title)",
      );
  const [pending, done] = await Promise.all([
    select().eq("status", "en_attente").order("created_at").limit(100),
    select()
      .neq("status", "en_attente")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  return { pending: unwrap(pending), done: unwrap(done) };
}

export type AdminReview = Awaited<
  ReturnType<typeof listAdminReviews>
>["pending"][number];
