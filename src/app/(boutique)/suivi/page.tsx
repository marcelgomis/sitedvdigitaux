import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { PageTitle } from "@/components/ui/page-title";
import { Card, Panel } from "@/components/ui/panel";
import { requestAccessLinks } from "@/lib/commandes/actions";

export const metadata: Metadata = { title: "Suivi de commande" };

export default function TrackingPage({ searchParams }: PageProps<"/suivi">) {
  return (
    <Panel>
      <div className="mx-auto max-w-lg space-y-6 py-4">
        <PageTitle
          title="Retrouver une commande"
          description="Indiquez l’e-mail utilisé lors de l’achat. Si une commande existe, vous recevrez un nouveau lien d’accès."
        />
        <Suspense>
          <ExpiredNotice searchParams={searchParams} />
        </Suspense>
        <Card>
          <ActionForm
            action={requestAccessLinks}
            fields={[
              {
                name: "email",
                label: "E-mail",
                type: "email",
                autoComplete: "email",
                required: true,
              },
            ]}
            submitLabel="Recevoir le lien"
            once
          />
        </Card>
        <p>
          Vous venez de commander sur cet appareil ?{" "}
          <Link
            href="/commande/retour"
            className="font-medium underline underline-offset-4"
          >
            Ouvrir ma dernière commande
          </Link>
        </p>
      </div>
    </Panel>
  );
}

async function ExpiredNotice({
  searchParams,
}: Pick<PageProps<"/suivi">, "searchParams">) {
  if ((await searchParams).lien !== "expire") return null;
  return (
    <p
      role="status"
      className="rounded-2xl bg-amber-100 p-4 font-medium text-amber-900"
    >
      Ce lien n’est plus valable. Demandez-en un nouveau ci-dessous.
    </p>
  );
}
