"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef } from "react";
import { useQueryForm } from "@/hooks/use-query-form";
import { cn } from "@/lib/cn";

/** Recherche de l'en-tête : elle garde le texte de l'adresse. */
export function SearchForm({ className }: { className?: string }) {
  const submit = useQueryForm();
  const input = useRef<HTMLInputElement>(null);
  const showSearch = useCallback((search: string, isFirst: boolean) => {
    if (!input.current) return;
    // Tapé pendant le chargement de la page : on n'y touche pas.
    if (isFirst && input.current.value) return;
    input.current.value = search;
  }, []);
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
      {/* Hors de Suspense : remplacer le champ effacerait un texte déjà tapé. */}
      <input
        ref={input}
        type="search"
        name="q"
        maxLength={80}
        aria-label="Rechercher un produit"
        placeholder="Rechercher un produit"
        enterKeyHint="search"
        className="h-12 w-full rounded-full bg-panel pr-4 pl-12 text-base shadow-sm placeholder:text-ink-muted"
      />
      <Suspense>
        <CurrentSearch onSearch={showSearch} />
      </Suspense>
    </form>
  );
}

/** Signale la recherche de l'adresse, au chargement puis à chaque changement. */
function CurrentSearch({
  onSearch,
}: {
  onSearch: (search: string, isFirst: boolean) => void;
}) {
  const search = useSearchParams().get("q") ?? "";
  const previous = useRef<string>(undefined);
  useEffect(() => {
    if (previous.current === search) return;
    onSearch(search, previous.current === undefined);
    previous.current = search;
  }, [onSearch, search]);
  return null;
}
