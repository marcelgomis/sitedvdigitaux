import {
  Compass,
  Heart,
  House,
  LifeBuoy,
  type LucideIcon,
  PackageSearch,
  ShoppingBag,
  ShoppingCart,
  UserRound,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const discoverNav: NavItem[] = [
  { href: "/", label: "Accueil", icon: House },
  { href: "/produits", label: "Explorer", icon: Compass },
  { href: "/aide", label: "Aide", icon: LifeBuoy },
];

export const personalNav: NavItem[] = [
  { href: "/suivi", label: "Suivi de commande", icon: PackageSearch },
  { href: "/compte/achats", label: "Mes achats", icon: ShoppingBag },
  { href: "/favoris", label: "Favoris", icon: Heart },
  { href: "/panier", label: "Panier", icon: ShoppingCart },
];

export const tabNav: NavItem[] = [
  { href: "/", label: "Accueil", icon: House },
  { href: "/produits", label: "Explorer", icon: Compass },
  { href: "/panier", label: "Panier", icon: ShoppingCart },
  { href: "/favoris", label: "Favoris", icon: Heart },
  { href: "/compte", label: "Compte", icon: UserRound },
];

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Onglet le plus précis : /admin/produits l'emporte sur /admin. */
export function activeHref(
  pathname: string | null,
  items: { href: string }[],
): string | undefined {
  return items
    .filter((item) => isActive(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
