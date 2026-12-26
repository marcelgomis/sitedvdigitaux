import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type PaginationProps = {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
};

/** Première, dernière et pages voisines ; null marque une coupure. */
export function visiblePages(page: number, pageCount: number) {
  const pages: (number | null)[] = [];
  for (let current = 1; current <= pageCount; current++) {
    const isVisible =
      current === 1 || current === pageCount || Math.abs(current - page) <= 1;
    if (isVisible) pages.push(current);
    else if (pages.at(-1) !== null) pages.push(null);
  }
  return pages;
}

const itemClass = "grid size-11 place-items-center rounded-full font-semibold";

export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex justify-center">
      <ul className="flex items-center gap-1">
        <li>
          {page > 1 && (
            <Link
              href={hrefFor(page - 1)}
              aria-label="Page précédente"
              className={cn(itemClass, "border border-line")}
            >
              <ChevronLeft aria-hidden className="size-5" />
            </Link>
          )}
        </li>
        {visiblePages(page, pageCount).map((item, index) => (
          <li key={item ?? `coupure-${index}`}>
            {item === null ? (
              <span aria-hidden className="px-1 text-ink-muted">
                …
              </span>
            ) : (
              <Link
                href={hrefFor(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={cn(
                  itemClass,
                  item === page
                    ? "bg-brand text-white"
                    : "border border-line hover:bg-canvas",
                )}
              >
                {item}
              </Link>
            )}
          </li>
        ))}
        <li>
          {page < pageCount && (
            <Link
              href={hrefFor(page + 1)}
              aria-label="Page suivante"
              className={cn(itemClass, "border border-line")}
            >
              <ChevronRight aria-hidden className="size-5" />
            </Link>
          )}
        </li>
      </ul>
    </nav>
  );
}
