import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { withNext } from "@/lib/auth/paths";

export function ExpiredLink({ next }: { next: string }) {
  return (
    <div className="space-y-4">
      <p>
        Ce lien a expiré ou a déjà servi. Vous pouvez en recevoir un nouveau.
      </p>
      <Link
        href={withNext("/mot-de-passe-oublie", next)}
        className={buttonClass()}
      >
        Recevoir un nouveau lien
      </Link>
    </div>
  );
}
