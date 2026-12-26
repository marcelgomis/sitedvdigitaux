const formatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

function assertAmount(amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(`Montant FCFA invalide : ${amount}`);
  }
}

/** Les montants sont toujours des entiers : le FCFA n'a pas de décimales. */
export function formatFcfa(amount: number): string {
  assertAmount(amount);
  // Espace insécable avant la devise, pour ne jamais la séparer du montant.
  return `${formatter.format(amount)}\u00a0FCFA`;
}

/**
 * Pourcentage de remise, ou null s'il n'y en a pas.
 * Arrondi vers le bas : on n'annonce jamais plus que la remise réelle.
 */
export function discountPercent(
  price: number,
  compareAt: number | null | undefined,
): number | null {
  assertAmount(price);
  if (compareAt == null) return null;
  assertAmount(compareAt);
  if (compareAt <= price) return null;
  const percent = Math.floor(((compareAt - price) * 100) / compareAt);
  return percent > 0 ? percent : null;
}
