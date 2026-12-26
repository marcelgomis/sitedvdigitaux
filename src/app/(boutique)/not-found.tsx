import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";

export default function NotFound() {
  return (
    <Panel>
      <h1 className="sr-only">Page introuvable</h1>
      <EmptyState
        icon={SearchX}
        title="Cette page n’existe pas"
        description="Le lien est peut-être incomplet, ou le produit n’est plus en vente."
        action={{ href: "/produits", label: "Voir les produits" }}
      />
    </Panel>
  );
}
