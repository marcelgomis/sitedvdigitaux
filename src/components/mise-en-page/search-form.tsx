"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useQueryForm } from "@/hooks/use-query-form";
import { cn } from "@/lib/cn";

/** Recherche de l'en-tête : elle garde le texte de l'adresse. */
export function SearchForm({ className }: { className?: string }) {
  const submit = useQueryForm();
  return (
    <form
      role="search"
      action="/produits"
      onSubmit={submit}
      className={cn("relative", className)}
    >
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted"
      />
      <Suspense fallback={<SearchInput />}>
        <CurrentSearchInput />
      </Suspense>
    </form>
  );
}

function CurrentSearchInput() {
  const search = useSearchParams().get("q") ?? "";
  return <SearchInput key={search} defaultValue={search} />;
}

function SearchInput({ defaultValue }: { defaultValue?: string }) {
  return (
    <input
      type="search"
      name="q"
      defaultValue={defaultValue}
      maxLength={80}
      aria-label="Rechercher un produit"
      placeholder="Rechercher un produit"
      enterKeyHint="search"
      className="h-12 w-full rounded-full bg-panel pr-4 pl-12 text-base shadow-sm placeholder:text-ink-muted"
    />
  );
}
