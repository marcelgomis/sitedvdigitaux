import Link from "next/link";
import { site } from "@/lib/site";

const links = [
  { href: "/produits", label: "Tous les produits" },
  { href: "/suivi", label: "Suivi de commande" },
  { href: "/compte", label: "Mon compte" },
];

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-6xl px-3 pt-6 pb-32 sm:px-6 lg:pb-10">
      <div className="flex flex-col gap-4 px-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="font-bold">{site.name}</p>
          <p className="text-sm text-ink-muted">
            Paiement par Wave, Orange Money ou carte bancaire.
          </p>
        </div>
        <nav aria-label="Pied de page">
          <ul className="flex flex-wrap gap-x-6">
            {links.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex min-h-11 items-center text-sm font-medium underline-offset-4 hover:underline"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
