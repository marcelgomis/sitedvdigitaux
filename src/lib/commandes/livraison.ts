import "server-only";
import { z } from "zod";
import { getSupabaseConfig } from "@/lib/env";
import { createServerClient, unwrap } from "@/lib/supabase/clients";

/** Le temps de lancer le téléchargement, pas de partager l'adresse. */
const LINK_SECONDS = 60;

const resultSchema = z.discriminatedUnion("result", [
  z.object({ result: z.literal("ok"), path: z.string() }),
  z.object({ result: z.enum(["introuvable", "sans-fichier", "quota"]) }),
]);

export type Delivery =
  | { result: "ok"; url: string }
  | { result: "introuvable" | "sans-fichier" | "quota" };

/**
 * Crée une adresse de courte durée vers le fichier vendu. L'appelant a déjà
 * vérifié que l'article appartient au visiteur ; la base contrôle le paiement
 * et le quota.
 */
export async function deliver(item: {
  id: string;
  slug: string;
}): Promise<Delivery> {
  const config = getSupabaseConfig();
  if (!config) return { result: "sans-fichier" };
  const client = createServerClient(config.url, config.secretKey);
  const answer = resultSchema.parse(
    unwrap(await client.rpc("register_download", { target_item: item.id })),
  );
  if (answer.result !== "ok") return answer;

  const extension = answer.path.split(".").at(-1);
  const { signedUrl } = unwrap(
    await client.storage
      .from("fichiers")
      .createSignedUrl(answer.path, LINK_SECONDS, {
        download: `${item.slug}.${extension}`,
      }),
  );
  return { result: "ok", url: signedUrl };
}
