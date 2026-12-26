import type { Product } from "@/lib/data/types";
import { formatFcfa } from "@/lib/prix";

type OrderSummaryProps = { items: Product[]; showItems?: boolean };

export function OrderSummary({ items, showItems = false }: OrderSummaryProps) {
  const total = items.reduce((sum, { price }) => sum + price, 0);
  const saved = items.reduce(
    (sum, { price, compareAt }) => sum + ((compareAt ?? price) - price),
    0,
  );
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Récapitulatif</h2>
      <dl className="space-y-2">
        {showItems ? (
          items.map((product) => (
            <Row
              key={product.slug}
              label={product.title}
              value={formatFcfa(product.price)}
            />
          ))
        ) : (
          <Row
            label={`${items.length} produit${items.length > 1 ? "s" : ""}`}
            value={formatFcfa(total)}
          />
        )}
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
          <dt className="font-semibold">Total</dt>
          <dd className="text-2xl font-extrabold whitespace-nowrap">
            {formatFcfa(total)}
          </dd>
        </div>
      </dl>
      {saved > 0 && (
        <p className="text-sm font-semibold text-digital">
          Vous économisez {formatFcfa(saved)}
        </p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-medium whitespace-nowrap">{value}</dd>
    </div>
  );
}
