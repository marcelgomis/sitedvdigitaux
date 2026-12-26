import { getCurrentOrder } from "@/lib/commandes";
import { findDownload } from "@/lib/commandes/service";

/**
 * Téléchargement simulé : un petit fichier texte remplace le vrai fichier.
 * En phase 5, cette route redirigera vers une adresse signée de courte durée.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/telechargement/[id]">,
) {
  const item = findDownload(await getCurrentOrder(), (await params).id);
  // Même réponse que l'article n'existe pas ou qu'il ne soit pas payé.
  if (!item) return new Response("Fichier introuvable", { status: 404 });

  return new Response(
    `Fichier de démonstration\n\n${item.title}\n\nLe vrai fichier sera livré ici une fois la boutique ouverte.\n`,
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${item.slug}.txt"`,
        "Cache-Control": "private, no-store",
      },
    },
  );
}
