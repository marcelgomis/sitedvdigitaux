"use client";

import { ErrorMessage } from "@/components/mise-en-page/error-message";
import "./globals.css";

/** Dernier recours : remplace toute la page, d'où les balises html et body. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="fr">
      <body className="font-sans">
        <title>Erreur</title>
        <main role="alert">
          <ErrorMessage onRetry={retry} />
        </main>
      </body>
    </html>
  );
}
