import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/ui/text-page";
import { getPaymentTexts } from "@/lib/paiement/textes";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Confidentialité",
  description: `Les données que ${site.name} collecte, pourquoi, et vos droits.`,
};

export default function PrivacyPage() {
  return (
    <TextPage
      title="Confidentialité"
      description="Nous demandons le minimum pour vous vendre un fichier et vous le livrer. Nous ne vendons pas vos données et n’utilisons aucun outil publicitaire."
      updated="30 décembre 2026"
    >
      <section>
        <h2>Ce que nous collectons</h2>
        <ul>
          <li>
            <strong>Quand vous achetez :</strong> votre e-mail, votre téléphone,
            les produits commandés, le montant, le moyen de paiement choisi et
            l’état du paiement.
          </li>
          <li>
            <strong>Quand vous téléchargez :</strong> la date de chaque
            téléchargement.
          </li>
          <li>
            <strong>Quand vous créez votre compte :</strong> votre nom, votre
            téléphone si vous l’indiquez, vos favoris et vos avis. Votre mot de
            passe est protégé et nous ne pouvons pas le lire.
          </li>
          <li>
            <strong>Pour éviter les abus :</strong> une empreinte de votre
            adresse IP ou de votre e-mail, qui sert à compter les essais.
          </li>
        </ul>
        <p>
          Nous ne recevons ni votre code secret Wave ou Orange Money, ni le
          numéro de votre carte bancaire.
        </p>
      </section>
      <section>
        <h2>Pourquoi</h2>
        <p>
          Ces données servent à vérifier votre paiement, à vous livrer vos
          fichiers, à vous envoyer votre reçu, à répondre à vos demandes et à
          tenir notre comptabilité. Nous n’envoyons pas de publicité.
        </p>
      </section>
      <section>
        <h2>Qui y a accès</h2>
        <p>Nous, et les services dont le site a besoin pour fonctionner :</p>
        <ul>
          <li>{getPaymentTexts().privacy}</li>
          <li>Supabase, pour la base de données et les fichiers ;</li>
          <li>Vercel, pour l’hébergement du site ;</li>
          <li>Resend, pour l’envoi des e-mails.</li>
        </ul>
        <p>
          Certains de ces services sont situés hors du Sénégal, notamment en
          Europe et aux États-Unis.
        </p>
      </section>
      <section>
        <h2>Combien de temps</h2>
        <ul>
          <li>
            Votre compte est gardé jusqu’à ce que vous demandiez sa suppression.
          </li>
          <li>
            Les commandes sont gardées le temps exigé par les règles de
            comptabilité.
          </li>
          <li>Les liens reçus par e-mail expirent après 90 jours.</li>
        </ul>
      </section>
      <section>
        <h2>Cookies et mémoire du navigateur</h2>
        <p>
          Nous utilisons seulement ce qui est nécessaire : un cookie qui retient
          votre dernière commande pendant 30 jours, des cookies de connexion si
          vous avez un compte, et la mémoire de votre navigateur pour votre
          panier et vos favoris.
        </p>
      </section>
      <section>
        <h2>Vos droits</h2>
        <p>
          La loi sénégalaise n° 2008-12 vous donne le droit de consulter vos
          données, de les faire corriger ou supprimer, et de vous opposer à leur
          utilisation. Écrivez-nous depuis la{" "}
          <Link href="/contact">page de contact</Link>, avec l’adresse e-mail
          concernée. Nous ne pouvons pas supprimer une donnée que la loi nous
          oblige à garder, comme une facture.
        </p>
        <p>
          Vous pouvez aussi vous adresser à la Commission de protection des
          données personnelles : <a href="https://www.cdp.sn">cdp.sn</a>.
        </p>
      </section>
    </TextPage>
  );
}
