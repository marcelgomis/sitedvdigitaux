import {
  CircleCheck,
  CircleX,
  Clock,
  type LucideIcon,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { OrderStatus } from "@/lib/data/types";

const statuses: Record<
  OrderStatus,
  { label: string; icon: LucideIcon; className: string }
> = {
  en_attente: {
    label: "En attente",
    icon: Clock,
    className: "bg-amber-100 text-amber-900",
  },
  payee: {
    label: "Payée",
    icon: CircleCheck,
    className: "bg-emerald-100 text-emerald-900",
  },
  a_verifier: {
    label: "À vérifier",
    icon: TriangleAlert,
    className: "bg-rose-100 text-rose-900",
  },
  echouee: {
    label: "Échouée",
    icon: CircleX,
    className: "bg-zinc-200 text-zinc-800",
  },
  expiree: {
    label: "Expirée",
    icon: Clock,
    className: "bg-zinc-200 text-zinc-800",
  },
  remboursee: {
    label: "Remboursée",
    icon: RotateCcw,
    className: "bg-zinc-200 text-zinc-800",
  },
};

export const statusLabel = (status: OrderStatus) => statuses[status].label;

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, icon: Icon, className } = statuses[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap",
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {label}
    </span>
  );
}
