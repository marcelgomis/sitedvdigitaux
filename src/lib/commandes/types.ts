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

export type OrderStore = {
  insert(order: StoredOrder): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<StoredOrder | undefined>;
  /**
   * Change l'état seulement si la commande attend encore son paiement, puis
   * renvoie la commande à jour. Deux appels simultanés n'ont qu'un effet.
   */
  settle(id: string, status: OrderStatus): Promise<StoredOrder>;
};
