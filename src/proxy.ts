import { type NextRequest, NextResponse } from "next/server";
import {
  CHECKOUT_PATH,
  isProtected,
  loginPath,
  SIGNUP_PATH,
  withNext,
} from "@/lib/auth/paths";
import { getSupabaseConfig } from "@/lib/env";
import { visitorAddress } from "@/lib/securite/adresse";
import { createSessionClient, SESSION_COOKIE } from "@/lib/supabase/session";

/**
 * Renouvelle la session, ce qu'une page ne peut pas faire, et renvoie les
 * visiteurs vers la connexion. C'est un premier filtre : chaque page réservée
 * vérifie elle-même le compte et ses droits.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname, search } = request.nextUrl;
  const config = getSupabaseConfig();
  const hasSession = request.cookies
    .getAll()
    .some(({ name }) => name.startsWith(SESSION_COOKIE));

  let isSignedIn = false;
  if (config && hasSession) {
    const client = createSessionClient(
      config,
      {
        getAll: () => request.cookies.getAll(),
        setAll(changes, headers) {
          for (const { name, value } of changes)
            request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of changes) {
            response.cookies.set(name, value, options);
          }
          for (const [name, value] of Object.entries(headers)) {
            response.headers.set(name, value);
          }
        },
      },
      visitorAddress(request.headers),
    );
    const { data } = await client.auth.getClaims();
    isSignedIn = Boolean(data);
  }

  // Acheter demande un compte : la plupart des visiteurs n'en ont pas encore.
  // Avec les données locales, il n'y a pas de comptes et l'achat reste ouvert.
  // Un formulaire envoyé passe : l'action vérifie elle-même le compte.
  const isCheckout =
    Boolean(config) && pathname === CHECKOUT_PATH && request.method !== "POST";
  if (isSignedIn || !(isCheckout || isProtected(pathname))) return response;
  const next = pathname + search;
  const target = isCheckout ? withNext(SIGNUP_PATH, next) : loginPath(next);
  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Garde l'effacement éventuel d'une session périmée.
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Toute page qui lit la session doit figurer ici.
  matcher: [
    "/compte/:path*",
    "/admin/:path*",
    "/commande",
    "/connexion",
    "/inscription",
    "/nouveau-mot-de-passe",
  ],
};
