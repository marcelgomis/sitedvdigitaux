import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { AuthCard } from "@/components/ui/auth-card";
import { LoadingLines } from "@/components/ui/loading-lines";
import { requestPasswordReset } from "@/lib/auth/actions";
import { safeNext, withNext } from "@/lib/auth/paths";

export const metadata: Metadata = { title: "Mot de passe oublié" };

const card = {
  title: "Mot de passe oublié",
  description:
    "Si un compte existe avec cet e-mail, vous recevrez un lien pour choisir un nouveau mot de passe.",
};

type ForgotProps = Pick<PageProps<"/mot-de-passe-oublie">, "searchParams">;

export default function ForgotPasswordPage({
  searchParams,
}: PageProps<"/mot-de-passe-oublie">) {
  return (
    <Suspense
      fallback={
        <AuthCard {...card}>
          <LoadingLines />
        </AuthCard>
      }
    >
      <ForgotPassword searchParams={searchParams} />
    </Suspense>
  );
}

async function ForgotPassword({ searchParams }: ForgotProps) {
  const next = safeNext((await searchParams).suite);
  return (
    <AuthCard
      {...card}
      footer={{
        text: "Vous vous en souvenez ?",
        href: withNext("/connexion", next),
        label: "Se connecter",
      }}
    >
      <ActionForm
        action={requestPasswordReset}
        hidden={{ suite: next }}
        once
        submitLabel="Recevoir le lien"
        fields={[
          {
            label: "E-mail",
            type: "email",
            name: "email",
            autoComplete: "email",
            required: true,
          },
        ]}
      />
    </AuthCard>
  );
}
