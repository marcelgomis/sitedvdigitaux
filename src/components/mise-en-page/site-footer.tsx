import Link from "next/link";
import { getPaymentTexts } from "@/lib/paiement/textes";
import { site } from "@/lib/site";

const groups = [
  {
    title: "Boutique",
    links: [
      { href: "/produits", label: "Tous les produits" },
      { href: "/suivi", label: "Suivi de commande" },
      { href: "/compte", label: "Mon compte" },
    ],
  },
  {
    title: "Aide",
    links: [
      { href: "/aide", label: "Questions fréquentes" },
      { href: "/contact", label: "Contact" },
      { href: "/remboursements", label: "Remboursements" },
    ],
  },
  {
    title: "Informations",
    links: [
      { href: "/conditions-de-vente", label: "Conditions de vente" },
      { href: "/confidentialite", label: "Confidentialité" },
      { href: "/mentions-legales", label: "Mentions légales" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-6xl px-3 pt-10 pb-32 sm:px-6 lg:pb-12">
      <div className="grid gap-8 px-2 md:grid-cols-[1fr_2fr]">
        <div className="max-w-xs space-y-1">
          <p className="font-bold">{site.name}</p>
          <p className="text-sm text-ink-muted">
            Paiement par {getPaymentTexts().methods}.
          </p>
        </div>
        <nav
          aria-label="Pied de page"
          className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3"
        >
          {groups.map(({ title, links }) => (
            <div key={title}>
              <p className="text-sm font-semibold">{title}</p>
              <ul>
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="flex min-h-11 items-center text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
