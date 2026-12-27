/**
 * Cookie lisible par JavaScript : il dit seulement « connecté », avec une
 * empreinte du compte, pour savoir quand synchroniser les favoris. Il ne donne
 * aucun droit.
 */
export const MARKER_COOKIE = "connecte";

export function readMarker(cookies: string): string | undefined {
  return cookies.match(/(?:^|; )connecte=([0-9a-f]{16})(?:;|$)/)?.[1];
}
