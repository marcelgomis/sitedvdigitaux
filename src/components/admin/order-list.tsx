import Link from "next/link";
import { OrderStatusBadge } from "@/components/ui/order-status-badge";
import type { OrderRow } from "@/lib/admin/commandes";
import { formatDate } from "@/lib/date";
import { methodLabels } from "@/lib/paiement/labels";
import { formatFcfa } from "@/lib/prix";

type OrderListProps = { orders: OrderRow[]; headingLevel?: "h2" | "h3" };

export function OrderList({
  orders,
  headingLevel: Heading = "h2",
}: OrderListProps) {
  return (
    <ul className="space-y-2">
      {orders.map((order) => (
        <li
          key={order.reference}
          className="relative flex flex-col gap-2 rounded-2xl bg-canvas p-4 xl:grid xl:grid-cols-[minmax(0,1fr)_14rem_7rem_9rem] xl:items-center xl:gap-4"
        >
          <div className="min-w-0">
            <Heading className="font-semibold">
              {/* Le lien couvre toute la ligne. */}
              <Link
                href={`/admin/commandes/${order.reference}`}
                className="underline-offset-4 after:absolute after:inset-0 after:rounded-2xl hover:underline"
              >
                {order.reference}
              </Link>
            </Heading>
            <p className="truncate text-sm text-ink-muted">
              {order.titles.join(", ")}
            </p>
          </div>
          <p className="text-sm text-ink-muted">
            <span className="block truncate">{order.email}</span>
            {formatDate(order.createdAt)}, {methodLabels[order.method]}
          </p>
          <p className="font-bold whitespace-nowrap xl:text-right">
            {formatFcfa(order.total)}
          </p>
          <div className="xl:justify-self-end">
            <OrderStatusBadge status={order.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}
