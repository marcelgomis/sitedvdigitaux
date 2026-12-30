import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";
import { SellerDetails } from "@/components/ui/seller-details";
import { getSeller } from "@/lib/vendeur";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Une question sur un produit, un paiement ou un téléchargement : comment nous joindre.",
};

export default function ContactPage() {
  const { whatsappUrl, email } = getSeller();
  return (
    <Panel>
      <div className="mx-auto max-w-2xl space-y-8 py-2 sm:py-6">
        <PageTitle
          title="Contact"
          description="Pour un achat, donnez la référence de votre commande. Elle commence par CMD et se trouve sur votre reçu."
        />
        {(whatsappUrl || email) && (
          <div className="flex flex-wrap gap-3">
            {whatsappUrl && (
              <a href={whatsappUrl} className={buttonClass()}>
                Écrire sur WhatsApp
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className={buttonClass(whatsappUrl ? "secondary" : "primary")}
              >
                Envoyer un e-mail
              </a>
            )}
          </div>
        )}
        <SellerDetails />
        <p>
          Ne nous envoyez jamais votre code secret Wave ou Orange Money, ni le
          numéro de votre carte. Nous ne vous les demanderons pas.
        </p>
        <p>
          Votre réponse est peut-être déjà sur la{" "}
          <Link
            href="/aide"
            className="font-medium underline underline-offset-4"
          >
            page d’aide
          </Link>
          .
        </p>
      </div>
    </Panel>
  );
}
