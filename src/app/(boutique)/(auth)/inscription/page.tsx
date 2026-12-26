import type { Metadata } from "next";
import { AuthCard } from "@/components/ui/auth-card";
import { Field } from "@/components/ui/field";

export const metadata: Metadata = { title: "Créer un compte" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Créer un compte"
      description="Un compte est facultatif : il garde tous vos achats au même endroit."
      submitLabel="Créer mon compte"
      footer={{
        text: "Déjà inscrit ?",
        href: "/connexion",
        label: "Se connecter",
      }}
    >
      <Field label="Nom" name="name" autoComplete="name" required />
      <Field
        label="E-mail"
        type="email"
        name="email"
        autoComplete="email"
        required
      />
      <Field
        label="Mot de passe"
        type="password"
        name="password"
        autoComplete="new-password"
        minLength={10}
        hint="10 caractères au minimum."
        required
      />
    </AuthCard>
  );
}
