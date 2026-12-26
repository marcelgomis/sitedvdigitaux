"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DemoForm } from "@/components/ui/demo-form";
import { Field } from "@/components/ui/field";
import { Card } from "@/components/ui/panel";
import type { Product } from "@/lib/data/types";
import { formatFcfa } from "@/lib/prix";
import { OrderSummary } from "./order-summary";

const methods = [
  { value: "wave", label: "Wave", hint: "Depuis l’application Wave" },
  {
    value: "orange-money",
    label: "Orange Money",
    hint: "Validation sur votre téléphone",
  },
  { value: "carte", label: "Carte bancaire", hint: "Visa ou Mastercard" },
];

export function CheckoutForm({ items }: { items: Product[] }) {
  const [email, setEmail] = useState("");
  const total = items.reduce((sum, { price }) => sum + price, 0);

  return (
    <DemoForm
      notice={
        <>
          Démonstration : aucun paiement n’a lieu.{" "}
          <Link href="/commande/retour" className="underline">
            Voir la page de confirmation
          </Link>
        </>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <Card aria-labelledby="coordonnees" className="space-y-4">
            <h2 id="coordonnees" className="text-xl font-bold">
              Vos coordonnées
            </h2>
            <Field
              label="E-mail"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              hint="Le lien de téléchargement sera envoyé à cette adresse."
            />
            {email.includes("@") && (
              <p className="rounded-2xl bg-panel p-4">
                Vérifiez bien l’adresse :{" "}
                <strong className="break-all">{email}</strong>
              </p>
            )}
            <Field
              label="Téléphone"
              type="tel"
              name="telephone"
              autoComplete="tel"
              inputMode="tel"
              placeholder="77 000 00 00"
              required
            />
          </Card>

          <Card aria-labelledby="paiement">
            <fieldset className="space-y-3">
              <legend id="paiement" className="mb-3 text-xl font-bold">
                Moyen de paiement
              </legend>
              {methods.map(({ value, label, hint }, index) => (
                <label
                  key={value}
                  className="flex min-h-16 items-center gap-4 rounded-2xl border-2 border-transparent bg-panel px-4 py-3 has-checked:border-brand"
                >
                  <input
                    type="radio"
                    name="moyen"
                    value={value}
                    defaultChecked={index === 0}
                    className="size-5 accent-brand"
                  />
                  <span>
                    <span className="block font-semibold">{label}</span>
                    <span className="text-sm text-ink-muted">{hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          </Card>
        </div>

        <Card className="space-y-5">
          <OrderSummary items={items} showItems />
          <Button type="submit" className="w-full">
            <Lock aria-hidden className="size-5" />
            Payer {formatFcfa(total)}
          </Button>
          <p className="text-sm text-ink-muted">
            Le paiement se fait sur la page sécurisée du prestataire. Nous ne
            voyons jamais votre code secret.
          </p>
        </Card>
      </div>
    </DemoForm>
  );
}
