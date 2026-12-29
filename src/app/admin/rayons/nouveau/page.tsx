import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/category-form";
import { Breadcrumb } from "@/components/mise-en-page/breadcrumb";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { AdminOnly } from "@/lib/auth/gates";

export const metadata: Metadata = { title: "Nouveau rayon" };

export default function NewCategoryPage() {
  return <AdminOnly path="/admin/rayons/nouveau">{renderForm}</AdminOnly>;
}

async function renderForm() {
  return (
    <>
      <Breadcrumb
        items={[{ href: "/admin/rayons", label: "Rayons" }]}
        current="Nouveau"
      />
      <PageTitle title="Nouveau rayon" />
      <Card className="max-w-xl">
        <CategoryForm />
      </Card>
    </>
  );
}
