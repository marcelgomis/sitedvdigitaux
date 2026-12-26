import { SectionNav } from "@/components/mise-en-page/section-nav";
import { Panel } from "@/components/ui/panel";

const items = [
  { href: "/compte", label: "Résumé" },
  { href: "/compte/achats", label: "Mes achats" },
  { href: "/compte/parametres", label: "Paramètres" },
];

/** L'accès sera réservé aux clients connectés en phase 4. */
export default function AccountLayout({ children }: LayoutProps<"/compte">) {
  return (
    <div className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6">
      <SectionNav label="Mon compte" items={items} />
      <Panel className="min-w-0 space-y-6">{children}</Panel>
    </div>
  );
}
