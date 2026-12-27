import { LogOut } from "lucide-react";
import { SectionNav } from "@/components/mise-en-page/section-nav";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { signOut } from "@/lib/auth/actions";

const items = [
  { href: "/compte", label: "Résumé" },
  { href: "/compte/achats", label: "Mes achats" },
  { href: "/compte/parametres", label: "Paramètres" },
];

/** L'accès est vérifié dans chaque page : un cadre ne protège pas son contenu. */
export default function AccountLayout({ children }: LayoutProps<"/compte">) {
  return (
    <div className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6">
      <SectionNav label="Mon compte" items={items} />
      <div className="min-w-0 space-y-4">
        <Panel className="space-y-6">{children}</Panel>
        <form action={signOut} className="flex justify-center lg:justify-end">
          <Button type="submit" variant="secondary">
            <LogOut aria-hidden className="size-5" />
            Se déconnecter
          </Button>
        </form>
      </div>
    </div>
  );
}
