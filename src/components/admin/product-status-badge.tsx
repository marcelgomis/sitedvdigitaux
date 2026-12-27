import { Badge } from "@/components/ui/badge";
import type { ProductStatus } from "@/lib/admin/produits";

const labels: Record<ProductStatus, string> = {
  brouillon: "Brouillon",
  publie: "En vente",
  archive: "Retiré de la vente",
};

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return (
    <Badge tone={status === "publie" ? "digital" : "neutral"}>
      {labels[status]}
    </Badge>
  );
}
