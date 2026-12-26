export type PaymentRequest = {
  orderReference: string;
  /** Montant en FCFA entiers. */
  amount: number;
  email: string;
  method: PaymentMethod;
  returnPath: string;
};

export type PaymentMethod = "wave" | "orange-money" | "carte";

export type PaymentCheck = {
  status: "en_attente" | "paye" | "echoue";
  amount: number;
  currency: string;
  orderReference: string;
};

/**
 * Contrat d'un prestataire de paiement. Changer de prestataire revient à
 * écrire un nouvel adaptateur. La lecture des notifications s'ajoutera en
 * phase 5, avec le vrai prestataire.
 */
export type PaymentProvider = {
  name: string;
  createCheckout(
    request: PaymentRequest,
  ): Promise<{ providerRef: string; redirectUrl: string }>;
  /** Interroge le prestataire : seule source fiable de l'état du paiement. */
  verifyPayment(providerRef: string): Promise<PaymentCheck>;
};
