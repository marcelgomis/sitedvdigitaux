"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import type { ComponentProps } from "react";
import { formats } from "@/components/produit/formats";
import { Button } from "@/components/ui/button";
import { Field, type FieldOption } from "@/components/ui/field";
import { Card } from "@/components/ui/panel";
import { useFormAction } from "@/hooks/use-form-action";
import { saveProduct } from "@/lib/admin/actions";
import type { CoverTheme } from "@/lib/data/types";
import { type FormState, NOT_SENT } from "@/lib/formulaire";

const themeLabels: Record<CoverTheme, string> = {
  foret: "Forêt",
  nuit: "Nuit",
  brique: "Brique",
  ocean: "Océan",
  prune: "Prune",
  citron: "Citron",
};

const toOptions = (labels: Record<string, string>): FieldOption[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

type ProductFormProps = {
  categories: { id: string; name: string }[];
  /** Valeurs d'un produit existant, avec son identifiant. */
  initial?: Record<string, string>;
};

const initialState: FormState = {};

export function ProductForm({ categories, initial = {} }: ProductFormProps) {
  const [state, submit, pending] = useFormAction(
    saveProduct,
    initialState,
    (values) => ({ error: NOT_SENT, values }),
  );
  const values = state.values ?? initial;
  const message = pending ? undefined : (state.error ?? state.success);

  const field = (
    name: string,
    props: Omit<ComponentProps<typeof Field>, "name">,
  ) => (
    <Field
      name={name}
      defaultValue={values[name]}
      error={state.fieldErrors?.[name]?.[0]}
      {...props}
    />
  );

  return (
    <form action={submit} className="space-y-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Présentation</h2>
        {field("title", {
          label: "Titre",
          required: true,
          maxLength: 120,
          hint: initial.id
            ? "L’adresse de la page ne change pas avec le titre."
            : "Il sert aussi à créer l’adresse de la page.",
        })}
        {field("summary", {
          label: "Résumé",
          required: true,
          maxLength: 200,
          hint: "Une phrase, affichée dans les résultats de recherche.",
        })}
        {field("description", {
          label: "Description",
          required: true,
          rows: 6,
          maxLength: 5000,
          hint: "Laissez une ligne vide entre deux paragraphes.",
        })}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("format", {
            label: "Format",
            options: Object.entries(formats).map(([value, { label }]) => ({
              value,
              label,
            })),
          })}
          {field("category", {
            label: "Rayon",
            options: categories.map(({ id, name }) => ({
              value: id,
              label: name,
            })),
          })}
        </div>
      </Card>
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Prix</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("price", {
            label: "Prix en FCFA",
            type: "number",
            inputMode: "numeric",
            min: 1,
            step: 1,
            required: true,
          })}
          {field("compareAt", {
            label: "Ancien prix en FCFA",
            type: "number",
            inputMode: "numeric",
            min: 1,
            step: 1,
            hint: "Seulement si le produit a vraiment été vendu à ce prix.",
          })}
        </div>
      </Card>
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Contenu</h2>
        {field("fileContent", {
          label: "Ce que contient le fichier",
          required: true,
          maxLength: 60,
          placeholder: "48 pages",
        })}
        {field("highlights", {
          label: "Points forts",
          rows: 4,
          hint: "Un par ligne.",
        })}
        {field("outline", {
          label: "Sommaire",
          rows: 5,
          hint: "Un chapitre par ligne. Facultatif.",
        })}
        {field("excerpt", {
          label: "Extrait",
          rows: 3,
          maxLength: 400,
          hint: "Facultatif.",
        })}
      </Card>
      <Card className="space-y-4">
        <h2 className="text-xl font-bold">Couverture dessinée</h2>
        <p className="text-sm text-ink-muted">
          Elle s’affiche tant que vous n’avez pas envoyé d’image.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("coverTitle", {
            label: "Titre court",
            required: true,
            maxLength: 40,
          })}
          {field("coverTheme", {
            label: "Couleurs",
            options: toOptions(themeLabels),
          })}
        </div>
      </Card>
      <div role={state.error ? "alert" : "status"}>
        {message && (
          <p
            className={
              state.error
                ? "flex gap-2 rounded-2xl bg-rose-100 p-4 font-medium text-rose-900"
                : "flex gap-2 rounded-2xl bg-emerald-100 p-4 font-medium text-emerald-900"
            }
          >
            {state.error ? (
              <TriangleAlert aria-hidden className="size-5 shrink-0" />
            ) : (
              <CircleCheck aria-hidden className="size-5 shrink-0" />
            )}
            {message}
          </p>
        )}
      </div>
      <Button type="submit" disabled={pending}>
        {pending
          ? "Un instant…"
          : initial.id
            ? "Enregistrer les changements"
            : "Créer le brouillon"}
      </Button>
    </form>
  );
}
