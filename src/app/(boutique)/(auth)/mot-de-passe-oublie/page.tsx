import type { Metadata } from "next";
import { ActionForm } from "@/components/ui/action-form";
import { AuthCard } from "@/components/ui/auth-card";
import { requestPasswordReset } from "@/lib/auth/actions";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Mot de passe oublié"
      description="Si un compte existe avec cet e-mail, vous recevrez un lien pour choisir un nouveau mot de passe."
      footer={{
        text: "Vous vous en souvenez ?",
        href: "/connexion",
        label: "Se connecter",
      }}
    >
      <ActionForm
        action={requestPasswordReset}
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
