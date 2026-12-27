export const LOGIN_PATH = "/connexion";
export const ACCOUNT_PATH = "/compte";

const protectedPaths = ["/compte", "/admin"];

export function isProtected(pathname: string): boolean {
  return protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/**
 * Page à ouvrir après la connexion. Seules nos pages protégées sont acceptées :
 * un lien piégé ne peut pas envoyer le client vers un autre site.
 */
export function safeNext(value: unknown): string {
  if (typeof value !== "string") return ACCOUNT_PATH;
  const base = "http://interne.invalid";
  const url = URL.parse(value, base);
  if (!url || url.origin !== base || !isProtected(url.pathname)) {
    return ACCOUNT_PATH;
  }
  return url.pathname + url.search;
}

export function loginPath(next: string): string {
  return `${LOGIN_PATH}?${new URLSearchParams({ suite: next })}`;
}
