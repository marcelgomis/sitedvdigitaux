import { useId } from "react";
import { formats } from "@/components/produit/formats";
import { Button } from "@/components/ui/button";
import { DemoForm } from "@/components/ui/demo-form";
import { controlClass, Field } from "@/components/ui/field";
import { Card } from "@/components/ui/panel";
import { cn } from "@/lib/cn";
import type { Category } from "@/lib/data/types";

export function ProductForm({ categories }: { categories: Category[] }) {
  const id = useId();
  return (
    <DemoForm notice="Démonstration : le produit n’a pas été enregistré.">
      <div className="space-y-6">
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">Présentation</h2>
          <Field label="Titre" name="title" required />
          <div className="space-y-1.5">
            <label htmlFor={`${id}-description`} className="block font-medium">
              Description
            </label>
            <textarea
              id={`${id}-description`}
              name="description"
              rows={5}
              className={cn(controlClass, "py-3")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Format"
              name="format"
              options={Object.entries(formats).map(([value, { label }]) => ({
                value,
                label,
              }))}
            />
            <SelectField
              label="Rayon"
              name="category"
              options={categories.map(({ slug, name }) => ({
                value: slug,
                label: name,
              }))}
            />
          </div>
        </Card>
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">Prix</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Prix en FCFA"
              name="price"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              required
            />
            <Field
              label="Ancien prix en FCFA"
              name="compareAt"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              hint="Seulement si le produit a vraiment été vendu à ce prix."
            />
          </div>
        </Card>
        <Card className="space-y-4">
          <h2 className="text-xl font-bold">Fichiers</h2>
          <Field
            label="Image de couverture"
            name="cover"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="[&_input]:py-2.5"
            hint="Carrée. Laissez le haut libre : le bouton favori s’y affiche."
          />
          <Field
            label="Fichier vendu"
            name="file"
            type="file"
            className="[&_input]:py-2.5"
            hint="Il restera privé, seuls les acheteurs y auront accès."
          />
        </Card>
        <Button type="submit">Enregistrer le produit</Button>
      </div>
    </DemoForm>
  );
}

type SelectFieldProps = {
  label: string;
  name: string;
  options: { value: string; label: string }[];
};

function SelectField({ label, name, options }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <select id={id} name={name} className={cn(controlClass, "h-12")}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
