import "server-only";
import { type ReactNode, Suspense } from "react";
import { LoadingLines } from "@/components/ui/loading-lines";
import { type CurrentUser, requireAdmin, requireUser } from "./session";

type GateProps = {
  /** Adresse de la page, pour y revenir après la connexion. */
  path: string;
  /** Appelée seulement une fois l'accès vérifié. */
  children: (user: CurrentUser) => ReactNode | Promise<ReactNode>;
};

export function UserOnly(props: GateProps) {
  return (
    <Suspense fallback={<LoadingLines />}>
      <Gate {...props} check={requireUser} />
    </Suspense>
  );
}

export function AdminOnly(props: GateProps) {
  return (
    <Suspense fallback={<LoadingLines />}>
      <Gate {...props} check={requireAdmin} />
    </Suspense>
  );
}

async function Gate({
  path,
  children,
  check,
}: GateProps & { check: (path: string) => Promise<CurrentUser> }) {
  return children(await check(path));
}
