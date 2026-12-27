import { redirect } from "next/navigation";
import { orderStore, rememberOrder } from "@/lib/commandes";
import { hashToken, RETURN_PATH } from "@/lib/commandes/service";

/**
 * Lien reçu par e-mail. Il ouvre la commande sur cet appareil, puis quitte
 * aussitôt cette adresse pour que le jeton n'y reste pas affiché.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/commande/acces/[token]">,
) {
  const { token } = await params;
  const order = /^[\w-]{43}$/.test(token)
    ? await orderStore.findByTokenHash(hashToken(token))
    : undefined;
  if (!order) redirect("/suivi?lien=expire");
  await rememberOrder(token);
  redirect(RETURN_PATH);
}
