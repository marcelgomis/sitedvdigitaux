/** Adresse du visiteur, ou une chaîne vide si elle est inconnue. */
export function visitorAddress(headers: Pick<Headers, "get">): string {
  // Vercel remplace cet en-tête : un visiteur ne peut pas le falsifier.
  return (headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
}
