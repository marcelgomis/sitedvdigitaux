type SalesBarsProps = { sales: { title: string; count: number }[] };

/** Barres horizontales d'une seule série, valeur écrite sur chaque ligne. */
export function SalesBars({ sales }: SalesBarsProps) {
  const max = Math.max(1, ...sales.map(({ count }) => count));
  return (
    <ul className="space-y-4">
      {sales.map(({ title, count }) => (
        <li key={title} className="space-y-1.5">
          <p className="flex justify-between gap-4 text-sm">
            <span className="min-w-0 truncate">{title}</span>
            <span className="font-semibold tabular-nums">
              {count}
              <span className="sr-only"> ventes</span>
            </span>
          </p>
          <div
            aria-hidden
            className="h-3 rounded-r-sm bg-brand"
            style={{ width: `${(count / max) * 100}%` }}
          />
        </li>
      ))}
    </ul>
  );
}
