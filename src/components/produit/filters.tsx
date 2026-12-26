"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { useQueryForm } from "@/hooks/use-query-form";
import { catalogueHref, type ProductQuery } from "@/lib/data/query";
import type { Category } from "@/lib/data/types";
import { formatFcfa } from "@/lib/prix";
import { formats } from "./formats";

const priceCaps = [2000, 4000, 6000];

export type FiltersProps = {
  basePath: string;
  query: ProductQuery;
  /** Vide quand le rayon est imposé par la page. */
  categories: Category[];
};

export function FiltersForm(props: FiltersProps & { onApply?: () => void }) {
  // La clé remet les cases en accord avec l'adresse (retour arrière, effacer).
  return (
    <FiltersFields
      key={catalogueHref(props.basePath, { ...props.query, page: 1 })}
      {...props}
    />
  );
}

function FiltersFields({
  basePath,
  query,
  categories,
  onApply,
}: FiltersProps & { onApply?: () => void }) {
  const submit = useQueryForm();
  return (
    <form
      action={basePath}
      onSubmit={(event) => {
        submit(event);
        onApply?.();
      }}
      className="space-y-6"
    >
      {query.search && <input type="hidden" name="q" value={query.search} />}
      {query.sort !== "recents" && (
        <input type="hidden" name="tri" value={query.sort} />
      )}
      <fieldset>
        <legend className="mb-1 font-semibold">Format</legend>
        {Object.entries(formats).map(([value, { plural }]) => (
          <Choice
            key={value}
            type="checkbox"
            name="format"
            value={value}
            label={plural}
            defaultChecked={query.formats.some((format) => format === value)}
          />
        ))}
      </fieldset>
      {categories.length > 0 && (
        <fieldset>
          <legend className="mb-1 font-semibold">Rayon</legend>
          {categories.map(({ slug, name }) => (
            <Choice
              key={slug}
              type="checkbox"
              name="rayon"
              value={slug}
              label={name}
              defaultChecked={query.categories.includes(slug)}
            />
          ))}
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-1 font-semibold">Prix</legend>
        <Choice
          type="radio"
          name="prix"
          value=""
          label="Tous les prix"
          defaultChecked={query.maxPrice === undefined}
        />
        {priceCaps.map((cap) => (
          <Choice
            key={cap}
            type="radio"
            name="prix"
            value={String(cap)}
            label={`${formatFcfa(cap)} ou moins`}
            defaultChecked={query.maxPrice === cap}
          />
        ))}
      </fieldset>
      <Choice
        type="checkbox"
        name="promo"
        value="1"
        label="En promotion"
        defaultChecked={query.onSale}
      />
      <Button type="submit" className="w-full">
        Appliquer
      </Button>
    </form>
  );
}

type ChoiceProps = {
  type: "checkbox" | "radio";
  name: string;
  value: string;
  label: string;
  defaultChecked: boolean;
};

function Choice({ label, ...props }: ChoiceProps) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input {...props} className="size-5 accent-brand" />
      {label}
    </label>
  );
}

export function FiltersDialog(props: FiltersProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className={buttonClass(
          "secondary",
          "border-transparent bg-canvas px-5 lg:hidden",
        )}
      >
        <SlidersHorizontal aria-hidden className="size-5" />
        Filtres
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fondu bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] animate-monter overflow-y-auto rounded-t-panel bg-panel p-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-xl font-bold">Filtres</Dialog.Title>
            <Dialog.Close
              aria-label="Fermer les filtres"
              className="grid size-11 place-items-center rounded-full bg-canvas"
            >
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <FiltersForm {...props} onApply={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
