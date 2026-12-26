"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { activeHref } from "@/lib/navigation";

type SectionNavProps = {
  label: string;
  items: { href: string; label: string }[];
};

/** Menu d'un espace (compte, admin) : défile sur mobile, vertical sur ordinateur. */
export function SectionNav({ label, items }: SectionNavProps) {
  const current = activeHref(usePathname(), items);
  return (
    <nav aria-label={label} className="min-w-0">
      <ul className="flex scrollbar-none gap-2 overflow-x-auto p-1 lg:flex-col">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={current === item.href ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-full px-5 font-medium whitespace-nowrap",
                current === item.href
                  ? "bg-brand text-white"
                  : "bg-panel hover:bg-line",
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
