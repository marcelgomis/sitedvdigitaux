"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import {
  activeHref,
  discoverNav,
  type NavItem,
  personalNav,
} from "@/lib/navigation";
import { useShop } from "@/lib/panier/store";

export function NavDrawer() {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        aria-label="Ouvrir le menu"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-panel shadow-sm lg:hidden"
      >
        <Menu aria-hidden className="size-5" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fondu bg-black/40 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-3 left-3 z-50 flex w-[min(20rem,calc(100vw-4rem))] animate-glisser flex-col overflow-hidden rounded-panel bg-canvas"
        >
          <div className="flex items-center justify-between border-b border-line p-4">
            <Dialog.Title className="text-lg font-bold">Menu</Dialog.Title>
            <Dialog.Close
              aria-label="Fermer le menu"
              className="grid size-11 place-items-center rounded-full bg-panel shadow-sm"
            >
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <DrawerLinks />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function DrawerLinks() {
  const cartCount = useShop(({ cart }) => cart.length);
  const current = activeHref(usePathname(), [...discoverNav, ...personalNav]);
  return (
    <nav aria-label="Menu" className="flex-1 space-y-4 overflow-y-auto p-4">
      <Group
        title="Découvrir"
        items={discoverNav}
        current={current}
        cartCount={cartCount}
      />
      <Group
        title="Mon espace"
        items={personalNav}
        current={current}
        cartCount={cartCount}
      />
      <div className="space-y-3 border-t border-line pt-4">
        <Dialog.Close asChild>
          <Link href="/connexion" className={buttonClass("primary", "w-full")}>
            Connexion
          </Link>
        </Dialog.Close>
        <Dialog.Close asChild>
          <Link
            href="/inscription"
            className={buttonClass("secondary", "w-full")}
          >
            Créer un compte
          </Link>
        </Dialog.Close>
      </div>
    </nav>
  );
}

type GroupProps = {
  title: string;
  items: NavItem[];
  current?: string;
  cartCount: number;
};

function Group({ title, items, current, cartCount }: GroupProps) {
  return (
    <div className="space-y-1 border-line not-first:border-t not-first:pt-4">
      <p className="px-4 text-sm text-ink-muted">{title}</p>
      <ul>
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Dialog.Close asChild>
              <Link
                href={href}
                aria-current={current === href ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-full px-4 font-medium",
                  current === href ? "bg-panel" : "hover:bg-panel/60",
                )}
              >
                <Icon aria-hidden className="size-5" />
                {label}
                {href === "/panier" && cartCount > 0 && (
                  <span className="ml-auto rounded-full bg-brand px-2.5 py-0.5 text-sm font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            </Dialog.Close>
          </li>
        ))}
      </ul>
    </div>
  );
}
