import type { Metadata } from "next";
import Link from "next/link";
import { OrderList } from "@/components/admin/order-list";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { statusLabel } from "@/components/ui/order-status-badge";
import { PageTitle } from "@/components/ui/page-title";
import { listOrders, orderFilterSchema } from "@/lib/admin/commandes";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { orderStatuses } from "@/lib/data/types";

export const metadata: Metadata = { title: "Commandes" };

type Props = PageProps<"/admin/commandes">;

export default function AdminOrdersPage({ searchParams }: Props) {
  return (
    <AdminOnly path="/admin/commandes">
      {(admin) => renderAdminOrders(admin, searchParams)}
    </AdminOnly>
  );
}

async function renderAdminOrders(
  admin: CurrentUser,
  searchParams: Props["searchParams"],
) {
  const { etat, q, page } = orderFilterSchema.parse(await searchParams);
  const { orders, hasNext } = await listOrders(admin, {
    status: etat,
    search: q,
    page,
  });
  const pageHref = (target: number) => {
    const params = new URLSearchParams({ page: String(target) });
    if (etat) params.set("etat", etat);
    if (q) params.set("q", q);
    return `/admin/commandes?${params}`;
  };
  return (
    <>
      <PageTitle
        title="Commandes"
        description="« À vérifier » signale un montant reçu différent du montant attendu."
      />
      <form
        action="/admin/commandes"
        className="grid items-end gap-3 sm:grid-cols-[1fr_12rem_auto]"
      >
        <Field
          label="Référence ou e-mail"
          name="q"
          type="search"
          defaultValue={q}
        />
        <Field
          label="État"
          name="etat"
          defaultValue={etat ?? ""}
          options={[
            { value: "", label: "Tous" },
            ...orderStatuses.map((value) => ({
              value,
              label: statusLabel(value),
            })),
          ]}
        />
        <Button type="submit" variant="secondary">
          Filtrer
        </Button>
      </form>
      {orders.length > 0 ? (
        <OrderList orders={orders} />
      ) : (
        <p className="text-ink-muted">Aucune commande trouvée.</p>
      )}
      {(page > 1 || hasNext) && (
        <nav aria-label="Pages" className="flex justify-between gap-3">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className={buttonClass("secondary")}
            >
              Plus récentes
            </Link>
          ) : (
            <span />
          )}
          {hasNext && (
            <Link
              href={pageHref(page + 1)}
              className={buttonClass("secondary")}
            >
              Plus anciennes
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
