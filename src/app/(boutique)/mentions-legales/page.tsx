import type { Metadata } from "next";
import Link from "next/link";
import { SellerDetails } from "@/components/ui/seller-details";
import { TextPage } from "@/components/ui/text-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: `Éditeur et hébergeurs du site ${site.name}.`,
};

export default function LegalNoticePage() {
  return (
    <TextPage title="Mentions légales" updated="29 décembre 2026">
      <section>
        <h2>Éditeur du site</h2>
        <SellerDetails />
      </section>
      <section>
        <h2>Hébergement</h2>
        <ul>
          <li>
            Le site est hébergé par Vercel Inc., aux États-Unis :{" "}
            <a href="https://vercel.com">vercel.com</a>.
          </li>
          <li>
            Les données et les fichiers sont hébergés par Supabase :{" "}
            <a href="https://supabase.com">supabase.com</a>.
          </li>
        </ul>
      </section>
      <section>
        <h2>Contenus</h2>
        <p>
          Les textes, les images et les fichiers vendus sont protégés par le
          droit d’auteur. Leur utilisation est décrite dans les{" "}
          <Link href="/conditions-de-vente">conditions de vente</Link>.
        </p>
      </section>
      <section>
        <h2>Réclamations</h2>
        <p>
          Pour signaler un problème ou un contenu, écrivez-nous depuis la{" "}
          <Link href="/contact">page de contact</Link>.
        </p>
      </section>
    </TextPage>
  );
}
