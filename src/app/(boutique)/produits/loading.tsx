import { ProductGridSkeleton } from "@/components/produit/product-grid";
import { Panel } from "@/components/ui/panel";

export default function Loading() {
  return (
    <Panel>
      <ProductGridSkeleton />
    </Panel>
  );
}
