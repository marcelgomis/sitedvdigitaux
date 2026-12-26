import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/ui/auth-card";
import { Field } from "@/components/ui/field";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Connexion"
      description="Retrouvez vos achats et vos favoris sur tous vos appareils."
      submitLabel="Se connecter"
      footer={{
        text: "Pas encore de compte ?",
        href: "/inscription",
        label: "Créer un compte",
      }}
    >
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
        autoComplete="current-password"
        required
      />
      <Link
        href="/mot-de-passe-oublie"
        className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
      >
        Mot de passe oublié ?
      </Link>
    </AuthCard>
  );
}
