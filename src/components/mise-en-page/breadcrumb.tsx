import { ChevronRight } from "lucide-react";
import Link from "next/link";

type BreadcrumbProps = {
  items: { href: string; label: string }[];
  current: string;
};

export function Breadcrumb({ items, current }: BreadcrumbProps) {
  return (
    <nav aria-label="Fil d’Ariane">
      <ol className="flex items-center gap-1 text-sm text-ink-muted">
        {items.map(({ href, label }) => (
          <li key={href} className="flex shrink-0 items-center gap-1">
            <Link
              href={href}
              className="flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              {label}
            </Link>
            <ChevronRight aria-hidden className="size-4" />
          </li>
        ))}
        <li aria-current="page" className="truncate font-semibold text-ink">
          {current}
        </li>
      </ol>
    </nav>
  );
}
