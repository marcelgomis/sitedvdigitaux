import { type NextRequest, NextResponse } from "next/server";
import { isProtected, loginPath } from "@/lib/auth/paths";
import { getSupabaseConfig } from "@/lib/env";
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
    const client = createSessionClient(config, {
      getAll: () => request.cookies.getAll(),
      setAll(changes, headers) {
        for (const { name, value } of changes) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of changes) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    });
    const { data } = await client.auth.getClaims();
    isSignedIn = Boolean(data);
  }

  if (isSignedIn || !isProtected(pathname)) return response;
  const redirect = NextResponse.redirect(
    new URL(loginPath(pathname + search), request.url),
  );
  // Garde l'effacement éventuel d'une session périmée.
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Toute page qui lit la session doit figurer ici.
  matcher: [
    "/compte/:path*",
    "/admin/:path*",
    "/connexion",
    "/nouveau-mot-de-passe",
  ],
};
