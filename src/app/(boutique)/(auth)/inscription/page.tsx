import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { AuthCard } from "@/components/ui/auth-card";
import { LoadingLines } from "@/components/ui/loading-lines";
import { signUp } from "@/lib/auth/actions";
import { CHECKOUT_PATH, safeNext, withNext } from "@/lib/auth/paths";
import { getUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Créer un compte" };

const card = {
  title: "Créer un compte",
  description:
    "Un compte gratuit pour acheter et garder tous vos achats au même endroit.",
};

/** Le client vient de toucher « Acheter ». */
const checkoutCard = {
  title: "Créez votre compte pour commander",
  description: "C’est gratuit, et vous passez directement à votre commande.",
};

type SignupProps = Pick<PageProps<"/inscription">, "searchParams">;

export default function SignupPage({
  searchParams,
}: PageProps<"/inscription">) {
  return (
    <Suspense
      fallback={
        <AuthCard {...card}>
          <LoadingLines />
        </AuthCard>
      }
    >
      <Signup searchParams={searchParams} />
    </Suspense>
  );
}

async function Signup({ searchParams }: SignupProps) {
  const next = safeNext((await searchParams).suite);
  if (await getUser()) redirect(next);
  const isCheckout = next.split("?")[0] === CHECKOUT_PATH;
  return (
    <AuthCard
      {...(isCheckout ? checkoutCard : card)}
      footer={{
        text: "Déjà inscrit ?",
        href: withNext("/connexion", next),
        label: "Se connecter",
      }}
    >
      <ActionForm
        action={signUp}
        hidden={{ suite: next }}
        submitLabel="Créer mon compte"
        fields={[
          {
            label: "Nom",
            name: "name",
            autoComplete: "name",
            maxLength: 80,
            required: true,
          },
          {
            label: "E-mail",
            type: "email",
            name: "email",
            autoComplete: "email",
            hint: "Relisez bien l’adresse : votre reçu y sera envoyé.",
            required: true,
          },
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
    </AuthCard>
  );
}
