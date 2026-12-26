"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { SlidersHorizontal, X } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/button";
import type { Category } from "@/lib/data/types";

const priceCaps = [
  { value: "", label: "Tous les prix" },
  { value: "2000", label: "Moins de 2 000 FCFA" },
  { value: "5000", label: "Moins de 5 000 FCFA" },
];

/** Présentation seule : les filtres seront actifs en phase 2. */
export function FiltersForm({ categories }: { categories: Category[] }) {
  return (
    <form action="/produits" className="space-y-6">
      <fieldset className="space-y-1">
        <legend className="mb-1 font-semibold">Rayon</legend>
        {categories.map((category) => (
          <label
            key={category.slug}
            className="flex min-h-11 items-center gap-3"
          >
            <input
              type="checkbox"
              name="rayon"
              value={category.slug}
              className="size-5 accent-brand"
            />
            {category.name}
          </label>
        ))}
      </fieldset>
      <fieldset className="space-y-1">
        <legend className="mb-1 font-semibold">Prix</legend>
        {priceCaps.map(({ value, label }) => (
          <label key={label} className="flex min-h-11 items-center gap-3">
            <input
              type="radio"
              name="prix"
              value={value}
              defaultChecked={value === ""}
              className="size-5 accent-brand"
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="promo"
          value="1"
          className="size-5 accent-brand"
        />
        En promotion
      </label>
      <Button type="submit" className="w-full">
        Appliquer
      </Button>
    </form>
  );
}

export function FiltersDialog({ categories }: { categories: Category[] }) {
  return (
    <Dialog.Root>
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
          <FiltersForm categories={categories} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
