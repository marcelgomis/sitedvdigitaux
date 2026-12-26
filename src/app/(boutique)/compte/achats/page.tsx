import type { Metadata } from "next";
import { DownloadList } from "@/components/panier/payment-result";
import { PageTitle } from "@/components/ui/page-title";
import { demoCart } from "@/lib/data/demo";

export const metadata: Metadata = { title: "Mes achats" };

export default function PurchasesPage() {
  return (
    <>
      <PageTitle
        title="Mes achats"
        description="Vos fichiers restent disponibles ici."
      />
      <DownloadList products={demoCart} />
    </>
  );
}
