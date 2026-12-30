import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/ui/text-page";

export const metadata: Metadata = {
  title: "Remboursements",
  description:
    "Dans quels cas un achat est remboursé, sous quel délai, et comment le demander.",
};

export default function RefundsPage() {
  return (
    <TextPage
      title="Remboursements"
      description="Vous pouvez changer d’avis avant d’avoir téléchargé. Un fichier défectueux est toujours corrigé ou remboursé."
      updated="29 décembre 2026"
    >
      <section>
        <h2>Vous avez changé d’avis</h2>
        <p>
          Vous avez sept jours ouvrables après l’achat pour demander un
          remboursement, sans donner de raison et sans frais. Il faut que le
          fichier concerné n’ait pas été téléchargé.
        </p>
        <p>
          En téléchargeant un fichier avant la fin de ce délai, vous acceptez de
          le recevoir tout de suite et vous renoncez à ce droit pour ce fichier.
        </p>
      </section>
      <section>
        <h2>Il y a un problème avec votre achat</h2>
        <p>
          Nous vous remboursons aussi dans ces cas, même après un téléchargement
          :
        </p>
        <ul>
          <li>
            le fichier est illisible ou incomplet, et nous n’arrivons pas à vous
            en fournir un bon ;
          </li>
          <li>le fichier ne correspond pas à sa description ;</li>
          <li>vous avez payé deux fois la même commande.</li>
        </ul>
        <p>
          Écrivez-nous dès que vous voyez le problème, avec une capture d’écran
          si possible.
        </p>
      </section>
      <section>
        <h2>Comment demander</h2>
        <p>
          Contactez-nous depuis la <Link href="/contact">page de contact</Link>{" "}
          avec la référence de votre commande, qui commence par CMD, et l’e-mail
          utilisé pour l’achat.
        </p>
      </section>
      <section>
        <h2>Délai et moyen de remboursement</h2>
        <p>
          Nous vous remboursons au plus tard quinze jours après votre demande,
          avec le même moyen de paiement, sans frais. L’accès aux fichiers
          remboursés est alors fermé.
        </p>
      </section>
    </TextPage>
  );
}
