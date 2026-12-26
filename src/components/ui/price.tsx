import { cn } from "@/lib/cn";
import { discountPercent, formatFcfa } from "@/lib/prix";

type PriceProps = {
  amount: number;
  compareAt?: number | null;
  size?: "md" | "lg";
};

export function Price({ amount, compareAt, size = "md" }: PriceProps) {
  const onSale = discountPercent(amount, compareAt) !== null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span
        className={cn(
          "font-extrabold whitespace-nowrap",
          size === "lg" ? "text-3xl" : "text-lg sm:text-xl",
          onSale && "text-promo-strong",
        )}
      >
        {onSale && <span className="sr-only">Prix en promotion : </span>}
        {formatFcfa(amount)}
      </span>
      {onSale && compareAt != null && (
        <s className="text-sm whitespace-nowrap text-ink-muted">
          <span className="sr-only">Ancien prix : </span>
          {formatFcfa(compareAt)}
        </s>
      )}
    </p>
  );
}
