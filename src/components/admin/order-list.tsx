import { OrderStatusBadge } from "@/components/ui/order-status-badge";
import { sumPrices } from "@/lib/data/demo";
import type { Order } from "@/lib/data/types";
import { formatDate } from "@/lib/date";
import { formatFcfa } from "@/lib/prix";

type OrderListProps = { orders: Order[]; headingLevel?: "h2" | "h3" };

export function OrderList({
  orders,
  headingLevel: Heading = "h2",
}: OrderListProps) {
  return (
    <ul className="space-y-2">
      {orders.map((order) => (
        <li
          key={order.reference}
          className="flex flex-col gap-2 rounded-2xl bg-canvas p-4 xl:grid xl:grid-cols-[minmax(0,1fr)_14rem_7rem_9rem] xl:items-center xl:gap-4"
        >
          <div className="min-w-0">
            <Heading className="font-semibold">{order.reference}</Heading>
            <p className="truncate text-sm text-ink-muted">
              {order.products.map(({ title }) => title).join(", ")}
            </p>
          </div>
          <p className="text-sm text-ink-muted">
            <span className="block truncate">{order.email}</span>
            {formatDate(order.createdAt)}, {order.method}
          </p>
          <p className="font-bold whitespace-nowrap xl:text-right">
            {formatFcfa(sumPrices(order.products))}
          </p>
          <div className="xl:justify-self-end">
            <OrderStatusBadge status={order.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}
