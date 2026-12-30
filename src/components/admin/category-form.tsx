import { ActionForm } from "@/components/ui/action-form";
import { saveCategory } from "@/lib/admin/actions-rayons";

type CategoryFormProps = {
  category?: {
    id: string;
    name: string;
    description: string;
    position: number;
  };
};

export function CategoryForm({ category }: CategoryFormProps) {
  return (
    <ActionForm
      action={saveCategory}
      hidden={category && { id: category.id }}
      submitLabel={category ? "Enregistrer" : "Créer le rayon"}
      fields={[
        {
          name: "name",
          label: "Nom",
          required: true,
          maxLength: 60,
          defaultValue: category?.name,
        },
        {
          name: "description",
          label: "Description",
          hint: "Une phrase courte, affichée sous le nom du rayon.",
          required: true,
          maxLength: 160,
          defaultValue: category?.description,
        },
        {
          name: "position",
          label: "Ordre d’affichage",
          type: "number",
          hint: "Le plus petit nombre s’affiche en premier.",
          required: true,
          defaultValue: String(category?.position ?? 0),
        },
      ]}
    />
  );
}
