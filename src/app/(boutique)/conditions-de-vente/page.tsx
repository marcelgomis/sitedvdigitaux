import type { Metadata } from "next";
import Link from "next/link";
import { SellerDetails } from "@/components/ui/seller-details";
import { TextPage } from "@/components/ui/text-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Conditions de vente",
  description: `Commande, paiement, livraison et utilisation des fichiers achetés sur ${site.name}.`,
};

export default function TermsPage() {
  return (
    <TextPage
      title="Conditions de vente"
      description="Elles s’appliquent à tous les achats faits sur ce site."
      updated="29 décembre 2026"
    >
      <section>
        <h2>1. Le vendeur</h2>
        <SellerDetails />
      </section>
      <section>
        <h2>2. Les produits</h2>
        <p>
          Nous vendons des fichiers à télécharger : e-books, formations et
          modèles. Aucun objet n’est envoyé par la poste. Le contenu, le format
          et la taille de chaque fichier sont indiqués sur sa fiche. Vérifiez
          que votre appareil peut l’ouvrir avant d’acheter.
        </p>
      </section>
      <section>
        <h2>3. Les prix</h2>
        <p>
          Les prix sont en francs CFA, toutes taxes comprises. Il n’y a pas de
          frais de livraison. Le prix à payer est celui affiché au moment où
          vous validez la commande. S’il a changé depuis l’ajout au panier, nous
          vous prévenons avant le paiement.
        </p>
      </section>
      <section>
        <h2>4. La commande et le paiement</h2>
        <p>
          Vous choisissez vos produits, vous indiquez votre e-mail et votre
          téléphone, vous vérifiez le total, puis vous payez avec Wave, Orange
          Money ou une carte bancaire sur la page de notre prestataire de
          paiement. La vente est conclue quand le prestataire nous confirme que
          le montant exact a été reçu. Un reçu vous est alors envoyé par e-mail.
        </p>
        <p>
          Si le montant reçu est différent du total, nous mettons la commande de
          côté et nous vous contactons.
        </p>
      </section>
      <section>
        <h2>5. La livraison</h2>
        <p>
          Vos fichiers sont disponibles dès la confirmation du paiement, sur la
          page de votre commande et par le lien envoyé avec le reçu. Ce lien est
          valable 90 jours. Vous pouvez en demander un nouveau sur la{" "}
          <Link href="/suivi">page de suivi</Link>. Chaque fichier peut être
          téléchargé 20 fois par période de 24 heures.
        </p>
        <p>
          Gardez une copie de vos fichiers. Si nous devions un jour fermer le
          site ou retirer définitivement un fichier, nous ne pourrions plus vous
          le fournir.
        </p>
      </section>
      <section>
        <h2>6. Rétractation et remboursement</h2>
        <p>
          Vous avez sept jours ouvrables pour changer d’avis, sans donner de
          raison, tant que vous n’avez pas téléchargé vos fichiers. Les cas et
          la marche à suivre sont décrits dans la page{" "}
          <Link href="/remboursements">Remboursements</Link>, qui fait partie de
          ces conditions.
        </p>
      </section>
      <section>
        <h2>7. Ce que vous pouvez faire du fichier</h2>
        <p>
          L’achat vous donne le droit d’utiliser le fichier pour vous-même ou
          pour votre propre activité, sans limite de durée. Vous pouvez en
          garder une copie de sauvegarde.
        </p>
        <p>
          Vous ne pouvez pas le revendre, le donner, le publier en ligne ou le
          partager dans un groupe, en entier ou en partie. Un modèle peut être
          modifié et utilisé dans votre activité, mais il ne peut pas être
          revendu comme modèle.
        </p>
      </section>
      <section>
        <h2>8. Notre responsabilité</h2>
        <p>
          Nous devons vous livrer un fichier lisible et conforme à sa
          description. Si ce n’est pas le cas, nous le corrigeons ou nous vous
          remboursons. Nos produits donnent des informations et des méthodes :
          ils ne garantissent pas un résultat, par exemple un niveau de ventes
          ou de revenus.
        </p>
      </section>
      <section>
        <h2>9. En cas de désaccord</h2>
        <p>
          Écrivez-nous d’abord depuis la{" "}
          <Link href="/contact">page de contact</Link> : nous chercherons une
          solution avec vous. Ces conditions suivent le droit sénégalais. À
          défaut d’accord, les tribunaux sénégalais compétents peuvent être
          saisis.
        </p>
      </section>
    </TextPage>
  );
}
