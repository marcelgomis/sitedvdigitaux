"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { activeHref, discoverNav, tabNav } from "@/lib/navigation";
import { CountBadge } from "./icon-link";

/** Liens de l'en-tête, sur ordinateur. */
export function HeaderNav() {
  return <HeaderNavView current={activeHref(usePathname(), discoverNav)} />;
}

export function HeaderNavView({ current }: { current?: string }) {
  return (
    <nav aria-label="Navigation principale" className="hidden lg:block">
      <ul className="flex gap-1">
        {discoverNav.map(({ href, label }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current === href ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-full px-4 font-medium",
                current === href ? "bg-panel shadow-sm" : "hover:bg-panel/60",
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Barre du bas, sur mobile. Masquée quand une barre d'achat est présente. */
export function TabBar({ cartCount }: { cartCount: number }) {
  return (
    <TabBarView
      cartCount={cartCount}
      current={activeHref(usePathname(), tabNav)}
    />
  );
}

export function TabBarView({
  cartCount,
  current,
}: {
  cartCount: number;
  current?: string;
}) {
  return (
    <nav
      aria-label="Navigation rapide"
      className="fixed inset-x-0 bottom-0 z-30 bg-canvas px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] group-has-[[data-barre-achat]]/site:hidden lg:hidden"
    >
      <ul className="grid grid-cols-5 rounded-panel bg-panel py-1 shadow-sm">
        {tabNav.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current === href ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-medium",
                current === href ? "text-brand" : "text-ink-muted",
              )}
            >
              <span className="relative">
                <Icon aria-hidden className="size-6" />
                {href === "/panier" && cartCount > 0 && (
                  <CountBadge count={cartCount} className="-top-2 -right-3" />
                )}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
