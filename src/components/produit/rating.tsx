import { Star } from "lucide-react";

const formatter = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function Rating({ average }: { average: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-semibold">
      <Star aria-hidden className="size-4 fill-amber-400 text-amber-400" />
      <span className="sr-only">Note : </span>
      {formatter.format(average)}
      <span className="sr-only"> sur 5</span>
    </span>
  );
}
