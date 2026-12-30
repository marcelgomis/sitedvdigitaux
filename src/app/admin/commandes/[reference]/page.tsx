import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumb } from "@/components/mise-en-page/breadcrumb";
import { ActionForm } from "@/components/ui/action-form";
import { LoadingLines } from "@/components/ui/loading-lines";
import {
  OrderStatusBadge,
  statusLabel,
} from "@/components/ui/order-status-badge";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import {
  confirmOrderPayment,
  decideOrder,
  recheckOrder,
  resendReceipt,
} from "@/lib/admin/actions";
import { getOrderDetails } from "@/lib/admin/commandes";
import { AdminOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { awaitsConfirmation } from "@/lib/commandes/service";
import { formatDateTime } from "@/lib/date";
import { methodLabels, WHATSAPP } from "@/lib/paiement/labels";
import { formatFcfa } from "@/lib/prix";

export const metadata: Metadata = { title: "Commande" };

export default function AdminOrderPage({
  params,
}: PageProps<"/admin/commandes/[reference]">) {
  return (
    <Suspense fallback={<LoadingLines />}>
      {params.then(({ reference }) => (
        <AdminOnly path={`/admin/commandes/${encodeURIComponent(reference)}`}>
          {(admin) => renderOrder(admin, reference)}
        </AdminOnly>
      ))}
    </Suspense>
  );
}

const sources: Record<string, string> = {
  notification: "notification du prestataire",
  retour: "retour du client",
  rapprochement: "vérification",
  admin: "administrateur",
};

async function renderOrder(admin: CurrentUser, reference: string) {
  const order = await getOrderDetails(admin, reference);
  if (!order) notFound();
  const [payment] = order.payments;
  const canConfirm = awaitsConfirmation(order.status, payment?.provider);
  const canRecheck =
    payment?.provider !== WHATSAPP &&
    ["en_attente", "echouee", "expiree"].includes(order.status);
  const canRefund = order.status === "payee" || order.status === "a_verifier";
  const facts = [
    { label: "E-mail", value: order.email },
    { label: "Téléphone", value: order.phone },
    { label: "Passée le", value: formatDateTime(order.created_at) },
    {
      label: "Payée le",
      value: order.paid_at ? formatDateTime(order.paid_at) : "Pas encore",
    },
    { label: "Moyen de paiement", value: methodLabels[order.method] },
    {
      label: "Paiement",
      value: payment ? `${payment.provider}, ${payment.provider_ref}` : "Aucun",
    },
    {
      label: "Reçu envoyé",
      value: order.receipt_sent_at
        ? formatDateTime(order.receipt_sent_at)
        : "Non",
    },
  ];

  return (
    <>
      <Breadcrumb
        items={[{ href: "/admin/commandes", label: "Commandes" }]}
        current={order.reference}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle title={order.reference} />
        <OrderStatusBadge status={order.status} />
      </div>

      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Articles</h2>
        <ul className="space-y-3">
          {order.items.map(({ id, title, price, downloads }) => (
            <li key={id} className="flex flex-wrap justify-between gap-2">
              <span className="min-w-0">
                {title}
                <span className="block text-sm text-ink-muted">
                  Téléchargements : {downloads[0]?.count ?? 0}
                </span>
              </span>
              <span className="font-semibold">{formatFcfa(price)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-line pt-4 text-lg font-bold">
          <span>Total</span>
          {formatFcfa(order.total)}
        </p>
      </Card>

      <Card>
        <h2 className="mb-4 text-xl font-bold">Informations</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {facts.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-ink-muted">{label}</dt>
              <dd className="font-medium wrap-break-word">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Historique</h2>
        {order.events.length === 0 && (
          <p className="text-ink-muted">Aucun changement pour le moment.</p>
        )}
        <ol className="space-y-3">
          {order.events.map((event) => {
            const amount = readAmount(event.details);
            return (
              <li key={event.id}>
                <span className="font-medium">
                  {statusLabel(event.from_status)} →{" "}
                  {statusLabel(event.to_status)}
                </span>
                <span className="block text-sm text-ink-muted">
                  {formatDateTime(event.created_at)},{" "}
                  {sources[event.source] ?? event.source}
                  {amount !== undefined && `, montant annoncé : ${amount} FCFA`}
                </span>
              </li>
            );
          })}
        </ol>
      </Card>

      {/* La clé vide les messages quand l'état change. */}
      <div key={order.status} className="grid items-start gap-4 xl:grid-cols-2">
        {canConfirm && (
          <Card className="space-y-4">
            <h2 className="text-xl font-bold">Confirmer le paiement</h2>
            <p>
              Ouvrez votre application {methodLabels[order.method]} et vérifiez
              que {formatFcfa(order.total)} sont bien arrivés. Une capture
              d’écran envoyée par le client ne suffit pas : elle peut être
              fausse.
            </p>
            <ActionForm
              action={confirmOrderPayment}
              hidden={{ reference }}
              confirm="J’ai vu l’argent arriver sur mon compte."
              submitLabel="Confirmer et livrer"
            />
          </Card>
        )}
        {canRecheck && (
          <Card className="space-y-4">
            <h2 className="text-xl font-bold">Vérifier le paiement</h2>
            <p>Redemande au prestataire si le client a payé.</p>
            <ActionForm
              action={recheckOrder}
              hidden={{ reference }}
              submitLabel="Vérifier maintenant"
            />
          </Card>
        )}
        {order.status === "a_verifier" && (
          <Card className="space-y-4">
            <h2 className="text-xl font-bold">Valider le paiement</h2>
            <p>
              Le montant reçu est différent du total. Comparez avec votre compte
              chez le prestataire avant de livrer.
            </p>
            <ActionForm
              action={decideOrder}
              hidden={{ reference, status: "payee" }}
              confirm="J’ai vérifié le montant reçu et j’accepte de livrer cette commande."
              submitLabel="Valider et livrer"
            />
          </Card>
        )}
        {order.status === "payee" && (
          <Card className="space-y-4">
            <h2 className="text-xl font-bold">Renvoyer le reçu</h2>
            <p>Le client reçoit un nouveau lien vers ses fichiers.</p>
            <ActionForm
              action={resendReceipt}
              hidden={{ reference }}
              variant="secondary"
              submitLabel="Renvoyer par e-mail"
            />
          </Card>
        )}
        {canRefund && (
          <Card className="space-y-4">
            <h2 className="text-xl font-bold">Noter un remboursement</h2>
            <p>
              Remboursez d’abord le client vous-même : ce bouton ne renvoie pas
              l’argent. Il ferme l’accès aux fichiers, sans retour possible.
            </p>
            <ActionForm
              action={decideOrder}
              hidden={{ reference, status: "remboursee" }}
              variant="secondary"
              confirm="Le client a déjà été remboursé."
              submitLabel="Marquer comme remboursée"
            />
          </Card>
        )}
      </div>
    </>
  );
}

/** Montant noté lors de la vérification, absent des décisions manuelles. */
function readAmount(details: unknown): number | undefined {
  if (typeof details !== "object" || details === null) return undefined;
  const { amount } = details as { amount?: unknown };
  return typeof amount === "number" ? amount : undefined;
}
