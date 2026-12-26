import { Heart, SearchX, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ErrorMessage } from "@/components/mise-en-page/error-message";
import { EmptyCart } from "@/components/panier/cart-view";
import { PaymentResult } from "@/components/panier/payment-result";
import { Pagination } from "@/components/produit/pagination";
import { ProductGridSkeleton } from "@/components/produit/product-grid";
import { EmptyState } from "@/components/ui/empty-state";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";
import { demoCart } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Aperçu des pages" };

const pages = [
  { href: "/", label: "Accueil" },
  { href: "/produits", label: "Catalogue" },
  { href: "/categories/creation", label: "Un rayon" },
  { href: "/produits/vendre-sur-whatsapp", label: "Fiche produit" },
  { href: "/favoris", label: "Favoris" },
  { href: "/panier", label: "Panier" },
  { href: "/commande", label: "Paiement" },
  { href: "/commande/retour", label: "Confirmation" },
  { href: "/suivi", label: "Suivi de commande" },
  { href: "/connexion", label: "Connexion" },
  { href: "/inscription", label: "Inscription" },
  { href: "/mot-de-passe-oublie", label: "Mot de passe oublié" },
  { href: "/nouveau-mot-de-passe", label: "Nouveau mot de passe" },
  { href: "/compte", label: "Compte" },
  { href: "/compte/achats", label: "Mes achats" },
  { href: "/compte/parametres", label: "Paramètres" },
  { href: "/admin", label: "Admin : tableau de bord" },
  { href: "/admin/produits", label: "Admin : produits" },
  { href: "/admin/produits/nouveau", label: "Admin : nouveau produit" },
  { href: "/admin/commandes", label: "Admin : commandes" },
  { href: "/admin/avis", label: "Admin : avis" },
];

/** Page de travail pour valider la phase 1. À supprimer en phase 2. */
export default function PreviewPage() {
  return (
    <Panel className="space-y-10">
      <PageTitle
        title="Aperçu des pages"
        description="Toutes les pages à valider, puis les états qu’on ne voit pas en naviguant."
      />
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {pages.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex h-full min-h-12 items-center rounded-2xl bg-canvas px-4 py-2 font-medium hover:bg-line"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <Example title="Panier vide">
        <EmptyCart />
      </Example>
      <Example title="Aucun favori">
        <EmptyState
          icon={Heart}
          title="Aucun favori"
          description="Touchez le cœur d’un produit pour le retrouver ici."
          action={{ href: "/produits", label: "Voir les produits" }}
        />
      </Example>
      <Example title="Recherche sans résultat">
        <EmptyState
          icon={SearchX}
          title="Aucun produit trouvé"
          description="Essayez un mot plus court ou retirez un filtre."
          action={{ href: "/produits", label: "Effacer la recherche" }}
        />
      </Example>
      <Example title="Aucun achat">
        <EmptyState
          icon={ShoppingBag}
          title="Aucun achat pour le moment"
          description="Vos fichiers apparaîtront ici après votre premier achat."
          action={{ href: "/produits", label: "Voir les produits" }}
        />
      </Example>
      <Example title="Paiement en vérification">
        <PaymentResult
          state="verification"
          products={demoCart}
          headingLevel="h3"
        />
      </Example>
      <Example title="Paiement échoué">
        <PaymentResult state="echoue" products={demoCart} headingLevel="h3" />
      </Example>
      <Example title="Erreur de chargement">
        <ErrorMessage />
      </Example>
      <Example title="Pagination">
        <Pagination page={1} pageCount={4} hrefFor={() => "/apercu"} />
      </Example>
      <Example title="Chargement du catalogue">
        <ProductGridSkeleton count={4} />
      </Example>
    </Panel>
  );
}

function Example({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-ink-muted">{title}</h2>
      <div className="rounded-card border border-line p-4">{children}</div>
    </section>
  );
}
