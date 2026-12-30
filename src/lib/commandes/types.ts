import type { OrderStatus } from "@/lib/data/types";
import type { PaymentMethod } from "@/lib/paiement/types";

export type OrderItem = {
  id: string;
  /** Titre et prix copiés à l'achat : ils ne changent plus ensuite. */
  slug: string;
  title: string;
  price: number;
  file: { type: string; size: string };
};

export type StoredOrder = {
  id: string;
  reference: string;
  /** Empreinte du jeton d'accès. Le jeton lui-même n'est jamais conservé. */
  tokenHash: string;
  /** Client connecté au moment de l'achat, ou null pour un achat sans compte. */
  userId: string | null;
  email: string;
  phone: string;
  method: PaymentMethod;
  createdAt: string;
  status: OrderStatus;
  total: number;
  items: OrderItem[];
  payment: { provider: string; providerRef: string; redirectUrl: string };
};

/** Résultat possible d'un paiement vérifié. */
export type Settlement = Extract<
  OrderStatus,
  "payee" | "a_verifier" | "echouee" | "expiree"
>;

/** Ce qui a déclenché la vérification. */
export type SettlementSource =
  "notification" | "retour" | "rapprochement" | "admin";

export type AccessLink = {
  tokenHash: string;
  orderId: string;
  expiresAt: string;
};

export type OrderStore = {
  insert(order: StoredOrder): Promise<void>;
  /** Jeton de l'achat, ou lien reçu par e-mail encore valable. */
  findByTokenHash(tokenHash: string): Promise<StoredOrder | undefined>;
  findByPayment(
    provider: string,
    providerRef: string,
  ): Promise<StoredOrder | undefined>;
  /**
   * Enregistre le résultat du paiement, puis renvoie la commande à jour.
   * Deux appels simultanés n'ont qu'un effet. Un paiement tardif reste accepté
   * après un échec, mais une commande payée ne change plus ici.
   */
  settle(
    id: string,
    status: Settlement,
    source: SettlementSource,
    details?: Record<string, string | number>,
  ): Promise<StoredOrder>;
  /** Commandes d'un prestataire à revérifier, les plus anciennes d'abord. */
  listToCheck(provider: string, limit: number): Promise<StoredOrder[]>;
  markChecked(id: string): Promise<void>;
  /** Commandes payées dont le reçu n'est pas parti. */
  listUnsentReceipts(limit: number): Promise<StoredOrder[]>;
  /** Vrai pour un seul appelant à la fois : c'est à lui d'envoyer le reçu. */
  claimReceipt(id: string): Promise<boolean>;
  markReceiptSent(id: string): Promise<void>;
  /** Commandes payées avec cette adresse, de la plus récente à la première. */
  listPaidByEmail(email: string, limit: number): Promise<StoredOrder[]>;
  addAccessLinks(links: AccessLink[]): Promise<void>;
  removeExpiredLinks(): Promise<void>;
};
