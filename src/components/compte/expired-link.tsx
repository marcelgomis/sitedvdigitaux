import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export function ExpiredLink() {
  return (
    <div className="space-y-4">
      <p>
        Ce lien a expiré ou a déjà servi. Vous pouvez en recevoir un nouveau.
      </p>
      <Link href="/mot-de-passe-oublie" className={buttonClass()}>
        Recevoir un nouveau lien
      </Link>
    </div>
  );
}
