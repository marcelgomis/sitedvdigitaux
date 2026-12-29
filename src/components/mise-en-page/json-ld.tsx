/** Description de la page pour les moteurs de recherche. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        // « < » est remplacé : un titre ne peut pas fermer la balise.
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
