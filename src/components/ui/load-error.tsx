"use client";

import { Button } from "./button";

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="space-y-4 py-10 text-center">
      <p>Les produits n’ont pas pu être chargés. Vérifiez votre connexion.</p>
      <Button onClick={onRetry}>Réessayer</Button>
    </div>
  );
}
