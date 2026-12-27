import { onSettled, orderStore } from "@/lib/commandes";
import { handleNotification } from "@/lib/commandes/service";
import { getPaymentProvider } from "@/lib/paiement";

const answer = (status: number) => new Response(null, { status });

/** Appelée par le prestataire de paiement. Son message n'est qu'un signal. */
export async function POST(request: Request) {
  const provider = getPaymentProvider();
  if (!provider) return answer(404);
  try {
    const result = await handleNotification(
      new URLSearchParams(await request.text()),
      { store: orderStore, provider, onSettled },
    );
    if (result === "refusee") return answer(403);
    if (result === "inconnue") return answer(404);
    return answer(200);
  } catch (error) {
    // Code d'erreur : le prestataire peut réessayer, et le rapprochement
    // quotidien rattrape le reste.
    console.error("Notification non traitée", error);
    return answer(503);
  }
}
