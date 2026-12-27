import type { Metadata } from "next";
import { ActionForm } from "@/components/ui/action-form";
import { AuthCard } from "@/components/ui/auth-card";
import { signUp } from "@/lib/auth/actions";

export const metadata: Metadata = { title: "Créer un compte" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Créer un compte"
      description="Un compte est facultatif : il garde tous vos achats au même endroit."
      footer={{
        text: "Déjà inscrit ?",
        href: "/connexion",
        label: "Se connecter",
      }}
    >
      <ActionForm
        action={signUp}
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
            hint: "Vous recevrez un lien pour confirmer cette adresse et choisir votre mot de passe.",
            required: true,
          },
        ]}
      />
    </AuthCard>
  );
}
