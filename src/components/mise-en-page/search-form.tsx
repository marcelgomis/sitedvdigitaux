import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

export function SearchForm({ className }: { className?: string }) {
  return (
    <form
      role="search"
      action="/produits"
      className={cn("relative", className)}
    >
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted"
      />
      <input
        type="search"
        name="q"
        aria-label="Rechercher un produit"
        placeholder="Rechercher un produit"
        enterKeyHint="search"
        className="h-12 w-full rounded-full bg-panel pr-4 pl-12 text-base shadow-sm placeholder:text-ink-muted"
      />
    </form>
  );
}
