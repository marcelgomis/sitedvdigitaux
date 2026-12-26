import type { Metadata } from "next";
import { AuthCard } from "@/components/ui/auth-card";
import { Field } from "@/components/ui/field";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default function NewPasswordPage() {
  return (
    <AuthCard title="Nouveau mot de passe" submitLabel="Enregistrer">
      <Field
        label="Nouveau mot de passe"
        type="password"
        name="password"
        autoComplete="new-password"
        minLength={10}
        hint="10 caractères au minimum."
        required
      />
      <Field
        label="Confirmer le mot de passe"
        type="password"
        name="confirmation"
        autoComplete="new-password"
        minLength={10}
        required
      />
    </AuthCard>
  );
}
