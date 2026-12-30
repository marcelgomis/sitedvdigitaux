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
  description:
    "C’est gratuit. Dès que votre compte est prêt, vous revenez à votre commande.",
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
        once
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
            // Le panier est gardé par le navigateur, pas par le compte.
            hint:
              next === CHECKOUT_PATH
                ? "Vous recevrez un lien pour choisir votre mot de passe. Ouvrez-le dans ce navigateur pour retrouver votre panier."
                : "Vous recevrez un lien pour confirmer cette adresse et choisir votre mot de passe.",
            required: true,
          },
        ]}
      />
    </AuthCard>
  );
}
