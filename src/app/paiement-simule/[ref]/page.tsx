import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { getPaymentProvider } from "@/lib/paiement";
import { getSimulatedPayment } from "@/lib/paiement/simulation";
import { formatFcfa } from "@/lib/prix";
import { decide } from "./actions";

export const metadata: Metadata = { title: "Paiement simulé" };

const choices = [
  { value: "paye", label: "Accepter le paiement" },
  { value: "echoue", label: "Refuser le paiement" },
  { value: "plus-tard", label: "Revenir sans payer" },
  { value: "montant-incorrect", label: "Payer un montant incorrect" },
];

/** Joue le rôle de la page du prestataire. N'existe pas en production. */
export default function SimulatedPaymentPage({
  params,
}: PageProps<"/paiement-simule/[ref]">) {
  return (
    <main className="grid min-h-dvh place-items-center bg-zinc-800 p-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Paiement simulé</h1>
          <p className="text-ink-muted">
            Cette page remplace celle du prestataire. Aucun argent ne circule :
            choisissez le résultat à tester.
          </p>
        </div>
        <Suspense fallback={<p role="status">Chargement</p>}>
          {params.then(({ ref }) => (
            <Decision paymentRef={ref} />
          ))}
        </Suspense>
      </div>
    </main>
  );
}

async function Decision({ paymentRef }: { paymentRef: string }) {
  const payment = getSimulatedPayment(paymentRef);
  if (getPaymentProvider()?.name !== "simulation" || !payment) notFound();
  return (
    <form action={decide.bind(null, paymentRef)} className="space-y-6">
      <dl className="flex justify-between gap-4 border-y border-line py-4">
        <div>
          <dt className="text-sm text-ink-muted">Commande</dt>
          <dd className="font-semibold">{payment.orderReference}</dd>
        </div>
        <div className="text-right">
          <dt className="text-sm text-ink-muted">Montant</dt>
          <dd className="font-semibold">{formatFcfa(payment.amount)}</dd>
        </div>
      </dl>
      <div className="grid gap-3">
        {choices.map(({ value, label }, index) => (
          <Button
            key={value}
            type="submit"
            name="choix"
            value={value}
            variant={index === 0 ? "primary" : "secondary"}
          >
            {label}
          </Button>
        ))}
      </div>
    </form>
  );
}
