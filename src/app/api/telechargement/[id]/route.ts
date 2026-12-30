import { getUser } from "@/lib/auth/session";
import { getCurrentOrder } from "@/lib/commandes";
import { deliver } from "@/lib/commandes/livraison";
import { findDownload } from "@/lib/commandes/service";
import { findMyDownload } from "@/lib/compte";
import { parseEnv } from "@/lib/env";
import { getPaymentProvider } from "@/lib/paiement";

const headers = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "private, no-store",
};
const answer = (text: string, status: number) =>
  new Response(text, { status, headers });

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/telechargement/[id]">,
) {
  const { id } = await params;
  // Dernière commande de cet appareil, sinon achats du compte connecté.
  let item = findDownload(await getCurrentOrder(), id);
  if (!item) {
    const user = await getUser();
    item = user && (await findMyDownload(user, id));
  }
  // Même réponse que l'article n'existe pas ou qu'il ne soit pas payé.
  if (!item) return answer("Fichier introuvable", 404);

  const delivery = await deliver(item);
  switch (delivery.result) {
    case "ok":
      return new Response(null, {
        status: 303,
        headers: {
          Location: delivery.url,
          "Cache-Control": "private, no-store",
        },
      });
    case "introuvable":
      return answer("Fichier introuvable", 404);
    case "quota":
      return answer(
        "Ce fichier a été téléchargé trop de fois aujourd’hui. Réessayez demain.",
        429,
      );
    case "sans-fichier":
      // Les produits fictifs n'ont pas de fichier : un texte le remplace, mais
      // seulement si le paiement est simulé ou sur une version d'essai Vercel.
      if (
        getPaymentProvider()?.name === "simulation" ||
        parseEnv(process.env).VERCEL_ENV === "preview"
      ) {
        return new Response(
          `Fichier de démonstration\n\n${item.title}\n\nCe produit fictif n’a pas de vrai fichier.\n`,
          {
            headers: {
              ...headers,
              "Content-Disposition": `attachment; filename="${item.slug}.txt"`,
            },
          },
        );
      }
      console.error(`Produit vendu sans fichier : ${item.slug}`);
      return answer(
        "Ce fichier n’est pas encore disponible. Votre achat est bien enregistré : réessayez plus tard.",
        503,
      );
  }
}
