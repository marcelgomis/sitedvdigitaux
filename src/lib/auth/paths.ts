export const LOGIN_PATH = "/connexion";
export const SIGNUP_PATH = "/inscription";
export const ACCOUNT_PATH = "/compte";
export const CHECKOUT_PATH = "/commande";

const protectedPaths = ["/compte", "/admin"];

export function isProtected(pathname: string): boolean {
  return protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/**
 * Page à ouvrir après la connexion. Seuls le paiement et nos pages protégées
 * sont acceptés : un lien piégé ne peut pas envoyer le client vers un autre site.
 */
export function safeNext(value: unknown): string {
  if (typeof value !== "string") return ACCOUNT_PATH;
  const base = "http://interne.invalid";
  const url = URL.parse(value, base);
  if (url?.origin !== base) return ACCOUNT_PATH;
  const isAllowed = url.pathname === CHECKOUT_PATH || isProtected(url.pathname);
  return isAllowed ? url.pathname + url.search : ACCOUNT_PATH;
}

export function loginPath(next: string): string {
  return `${LOGIN_PATH}?${new URLSearchParams({ suite: next })}`;
}

/** Lien entre les pages de connexion, qui garde la page à ouvrir ensuite. */
export function withNext(path: string, next: string): string {
  if (next === ACCOUNT_PATH) return path;
  return `${path}?${new URLSearchParams({ suite: next })}`;
}

/** Page de paiement d'un produit, ou du panier. */
export function checkoutPath(slug?: string): string {
  if (!slug) return CHECKOUT_PATH;
  return `${CHECKOUT_PATH}?${new URLSearchParams({ produit: slug })}`;
}
