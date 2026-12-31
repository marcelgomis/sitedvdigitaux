import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { AuthCard } from "@/components/ui/auth-card";
import { LoadingLines } from "@/components/ui/loading-lines";
import { signIn } from "@/lib/auth/actions";
import { safeNext, withNext } from "@/lib/auth/paths";
import { getUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Connexion" };

const card = {
  title: "Connexion",
  description: "Retrouvez vos achats et vos favoris sur tous vos appareils.",
};

type LoginProps = Pick<PageProps<"/connexion">, "searchParams">;

export default function LoginPage({ searchParams }: PageProps<"/connexion">) {
  return (
    <Suspense
      fallback={
        <AuthCard {...card}>
          <LoadingLines />
        </AuthCard>
      }
    >
      <Login searchParams={searchParams} />
    </Suspense>
  );
}

async function Login({ searchParams }: LoginProps) {
  const next = safeNext((await searchParams).suite);
  if (await getUser()) redirect(next);
  return (
    <AuthCard
      {...card}
      footer={{
        text: "Pas encore de compte ?",
        href: withNext("/inscription", next),
        label: "Créer un compte",
      }}
    >
      <ActionForm
        action={signIn}
        hidden={{ suite: next }}
        submitLabel="Se connecter"
        fields={[
          {
            label: "E-mail",
            type: "email",
            name: "email",
            autoComplete: "email",
            required: true,
          },
          {
            label: "Mot de passe",
            type: "password",
            name: "password",
            autoComplete: "current-password",
            required: true,
          },
        ]}
      />
      <Link
        href={withNext("/mot-de-passe-oublie", next)}
        className="mt-2 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
      >
        Mot de passe oublié ?
      </Link>
    </AuthCard>
  );
}
