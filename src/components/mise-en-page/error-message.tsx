"use client";

import { CloudAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorMessage({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-rose-100 text-rose-900">
        <CloudAlert aria-hidden className="size-7" />
      </span>
      <h2 className="text-xl font-bold">Cette page n’a pas pu s’afficher</h2>
      <p className="text-ink-muted">
        Vérifiez votre connexion puis réessayez. Votre panier est conservé.
      </p>
      <Button onClick={onRetry} className="mt-2">
        Réessayer
      </Button>
    </div>
  );
}
