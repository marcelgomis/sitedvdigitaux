import type { Metadata } from "next";
import { DownloadList } from "@/components/panier/download-list";
import { PageTitle } from "@/components/ui/page-title";
import { demoPurchases } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Mes achats" };

export default function PurchasesPage() {
  return (
    <>
      <PageTitle
        title="Mes achats"
        description="Exemple : vos vrais achats apparaîtront ici avec les comptes."
      />
      <DownloadList
        enabled={false}
        items={demoPurchases.map((product) => ({
          id: product.slug,
          title: product.title,
          file: product.file,
        }))}
      />
    </>
  );
}
