"use client";

import { ArrowDownWideNarrow, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  catalogueHref,
  type ProductQuery,
  type Sort,
  sorts,
} from "@/lib/data/query";

type SortSelectProps = { basePath: string; query: ProductQuery };

export function SortSelect({ basePath, query }: SortSelectProps) {
  const router = useRouter();
  return (
    <label className="relative flex min-h-12 min-w-0 flex-1 items-center rounded-full bg-canvas sm:flex-none">
      <span className="sr-only">Trier par</span>
      <ArrowDownWideNarrow
        aria-hidden
        className="pointer-events-none absolute left-4 size-5"
      />
      <select
        key={query.sort}
        defaultValue={query.sort}
        onChange={(event) =>
          router.push(
            catalogueHref(basePath, {
              ...query,
              sort: event.target.value as Sort,
              page: 1,
            }),
          )
        }
        className="min-h-12 w-full appearance-none rounded-full bg-transparent pr-11 pl-12 text-base font-semibold"
      >
        {sorts.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-4 size-5"
      />
    </label>
  );
}
