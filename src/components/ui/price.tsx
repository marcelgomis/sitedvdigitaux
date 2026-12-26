import { cn } from "@/lib/cn";
import { discountPercent, formatFcfa } from "@/lib/prix";

type PriceProps = { amount: number; compareAt?: number | null };

export function Price({ amount, compareAt }: PriceProps) {
  const onSale = discountPercent(amount, compareAt) !== null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={cn("text-xl font-extrabold", onSale && "text-promo")}>
        {onSale && <span className="sr-only">Prix en promotion : </span>}
        {formatFcfa(amount)}
      </span>
      {onSale && compareAt != null && (
        <s className="text-sm text-ink-muted">
          <span className="sr-only">Ancien prix : </span>
          {formatFcfa(compareAt)}
        </s>
      )}
    </p>
  );
}
