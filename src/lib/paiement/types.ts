export type PaymentRequest = {
  orderReference: string;
  /** Montant en FCFA entiers. */
  amount: number;
  email: string;
  phone: string;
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
 * écrire un nouvel adaptateur.
 */
export type PaymentProvider = {
  name: string;
  /** Durée, en millisecondes, avant d'abandonner une commande impayée. */
  expiresAfter?: number;
  createCheckout(
    request: PaymentRequest,
  ): Promise<{ providerRef: string; redirectUrl: string }>;
  /**
   * Interroge le prestataire : seule source fiable de l'état du paiement.
   * Rend undefined quand seul un administrateur peut confirmer le paiement.
   */
  verifyPayment(providerRef: string): Promise<PaymentCheck | undefined>;
  /**
   * Paiement concerné par une notification, ou undefined si elle ne vient pas
   * du prestataire. Son contenu n'est jamais cru : il faut ensuite vérifier.
   */
  readNotification(body: URLSearchParams): string | undefined;
};
