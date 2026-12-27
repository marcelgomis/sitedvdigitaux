/** Emplacement affiché pendant une lecture sur le serveur. */
export function LoadingLines() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Chargement…</span>
      <div
        aria-hidden
        className="h-8 w-1/2 animate-pulse rounded-2xl bg-line"
      />
      <div aria-hidden className="h-12 animate-pulse rounded-2xl bg-line" />
      <div aria-hidden className="h-12 animate-pulse rounded-2xl bg-line" />
    </div>
  );
}
