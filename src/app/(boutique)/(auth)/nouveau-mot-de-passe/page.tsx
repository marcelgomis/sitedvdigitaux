import type { Metadata } from "next";
import { Suspense } from "react";
import { ExpiredLink } from "@/components/compte/expired-link";
import { ActionForm } from "@/components/ui/action-form";
import { AuthCard } from "@/components/ui/auth-card";
import { LoadingLines } from "@/components/ui/loading-lines";
import { setPassword } from "@/lib/auth/actions";
import { safeNext } from "@/lib/auth/paths";
import { getUser, hasRecentLink } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Choisir un mot de passe" };

type NewPasswordProps = Pick<
  PageProps<"/nouveau-mot-de-passe">,
  "searchParams"
>;

export default function NewPasswordPage({
  searchParams,
}: PageProps<"/nouveau-mot-de-passe">) {
  return (
    <AuthCard title="Choisir un mot de passe">
      <Suspense fallback={<LoadingLines />}>
        <NewPasswordForm searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function NewPasswordForm({ searchParams }: NewPasswordProps) {
  const next = safeNext((await searchParams).suite);
  const user = await getUser();
  if (!user || !(await hasRecentLink(user.client))) {
    return <ExpiredLink next={next} />;
  }
  return (
    <div className="space-y-4">
      <p>
        Pour le compte <strong className="break-all">{user.email}</strong>
      </p>
      <ActionForm
        action={setPassword}
        hidden={{ suite: next }}
        submitLabel="Enregistrer"
        fields={[
          {
            label: "Mot de passe",
            type: "password",
            name: "password",
            autoComplete: "new-password",
            minLength: 10,
            hint: "10 caractères au minimum.",
            required: true,
          },
          {
            label: "Confirmer le mot de passe",
            type: "password",
            name: "confirmation",
            autoComplete: "new-password",
            required: true,
          },
        ]}
      />
    </div>
  );
}
