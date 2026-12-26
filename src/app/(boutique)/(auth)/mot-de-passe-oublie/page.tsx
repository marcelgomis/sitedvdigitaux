import type { Metadata } from "next";
import { AuthCard } from "@/components/ui/auth-card";
import { Field } from "@/components/ui/field";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Mot de passe oublié"
      description="Si un compte existe avec cet e-mail, vous recevrez un lien pour choisir un nouveau mot de passe."
      submitLabel="Recevoir le lien"
      footer={{
        text: "Vous vous en souvenez ?",
        href: "/connexion",
        label: "Se connecter",
      }}
    >
      <Field
        label="E-mail"
        type="email"
        name="email"
        autoComplete="email"
        required
      />
    </AuthCard>
  );
}
