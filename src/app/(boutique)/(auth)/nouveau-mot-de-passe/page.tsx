import type { Metadata } from "next";
import { Suspense } from "react";
import { ExpiredLink } from "@/components/compte/expired-link";
import { ActionForm } from "@/components/ui/action-form";
import { AuthCard } from "@/components/ui/auth-card";
import { LoadingLines } from "@/components/ui/loading-lines";
import { setPassword } from "@/lib/auth/actions";
import { getUser, hasRecentLink } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Choisir un mot de passe" };

export default function NewPasswordPage() {
  return (
    <AuthCard title="Choisir un mot de passe">
      <Suspense fallback={<LoadingLines />}>
        <NewPasswordForm />
      </Suspense>
    </AuthCard>
  );
}

async function NewPasswordForm() {
  const user = await getUser();
  if (!user || !(await hasRecentLink(user.client))) return <ExpiredLink />;
  return (
    <div className="space-y-4">
      <p>
        Pour le compte <strong className="break-all">{user.email}</strong>
      </p>
      <ActionForm
        action={setPassword}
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
