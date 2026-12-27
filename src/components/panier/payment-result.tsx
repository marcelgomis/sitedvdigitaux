import {
  CircleCheck,
  CircleX,
  Loader,
  type LucideIcon,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { StoredOrder } from "@/lib/commandes/types";
import type { OrderStatus } from "@/lib/data/types";
import { formatFcfa } from "@/lib/prix";
import { ClearPurchased, RefreshWhilePending } from "./after-payment";
import { DownloadList } from "./download-list";

type View = {
  icon: LucideIcon;
  title: string;
  text: string;
  className: string;
};

const failed: View = {
  icon: CircleX,
  title: "Le paiement n’a pas abouti",
  text: "Votre commande n’a pas été validée. Vous pouvez réessayer.",
  className: "bg-rose-100 text-rose-900",
};

const views: Record<OrderStatus, View> = {
  en_attente: {
    icon: Loader,
    title: "Vérification du paiement",
    text: "Nous attendons la confirmation du prestataire. Cette page se met à jour toute seule.",
    className: "bg-accent-soft text-accent",
  },
  payee: {
    icon: CircleCheck,
    title: "Paiement confirmé",
    text: "Vos fichiers sont prêts. Un reçu avec un lien d’accès arrive aussi par e-mail.",
    className: "bg-emerald-100 text-emerald-900",
  },
  a_verifier: {
    icon: TriangleAlert,
    title: "Paiement en cours de contrôle",
    text: "Le montant reçu ne correspond pas à la commande. Ne payez pas une seconde fois : gardez la référence ci-dessous.",
    className: "bg-amber-100 text-amber-900",
  },
  echouee: failed,
  expiree: failed,
  remboursee: {
    ...failed,
    title: "Commande remboursée",
    text: "Les fichiers de cette commande ne sont plus disponibles.",
  },
};

export function PaymentResult({ order }: { order: StoredOrder }) {
  const { icon: Icon, title, text, className } = views[order.status];
  const pending = order.status === "en_attente";
  const canRetry = order.status === "echouee" || order.status === "expiree";
  const retryHref =
    order.items.length === 1
      ? `/commande?produit=${order.items[0].slug}`
      : "/commande";

  return (
    <div className="mx-auto max-w-lg space-y-6 py-6 text-center">
      <span
        className={cn(
          "mx-auto grid size-20 place-items-center rounded-full",
          className,
        )}
      >
        <Icon
          aria-hidden
          className={cn(
            "size-9",
            pending &&
              "motion-safe:animate-spin motion-safe:[animation-duration:3s]",
          )}
        />
      </span>
      <div role="status" className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-ink-muted">{text}</p>
      </div>
      <p className="text-sm text-ink-muted">
        Commande {order.reference}, {formatFcfa(order.total)}
      </p>
      {order.status === "payee" && (
        <>
          <DownloadList items={order.items} />
          <ClearPurchased slugs={order.items.map(({ slug }) => slug)} />
        </>
      )}
      {pending && (
        <>
          <RefreshWhilePending />
          <a href={order.payment.redirectUrl} className={buttonClass()}>
            Reprendre le paiement
          </a>
        </>
      )}
      {canRetry && (
        <Link href={retryHref} className={buttonClass()}>
          Réessayer le paiement
        </Link>
      )}
    </div>
  );
}
