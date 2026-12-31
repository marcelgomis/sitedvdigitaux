"use client";

import { Lock, MessageCircle, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Card } from "@/components/ui/panel";
import { useFormAction } from "@/hooks/use-form-action";
import { type CheckoutState, startCheckout } from "@/lib/commandes/actions";
import type { Product } from "@/lib/data/types";
import { NOT_SENT } from "@/lib/formulaire";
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

export type PaymentInfo = {
  /** Le client commande ici, puis nous écrit pour payer. */
  onWhatsapp: boolean;
  /** WhatsApp du vendeur, pour une question avant de payer. */
  questionsUrl?: string;
};

type CheckoutFormProps = {
  items: Product[];
  payment: PaymentInfo;
  email?: string;
};

const initialState: CheckoutState = {};

export function CheckoutForm({
  items,
  payment,
  email: accountEmail = "",
}: CheckoutFormProps) {
  const { onWhatsapp, questionsUrl } = payment;
  const [state, submit, pending] = useFormAction(
    startCheckout,
    initialState,
    ({ email = "", phone = "", method = "" }) => ({
      message: `${NOT_SENT} Aucun montant n’a été débité.`,
      values: { email, phone, method },
    }),
  );
  const [email, setEmail] = useState(accountEmail);
  const total = items.reduce((sum, { price }) => sum + price, 0);
  const method = state.values?.method || "wave";

  return (
    <form action={submit}>
      {items.map(({ slug }) => (
        <input key={slug} type="hidden" name="slug" value={slug} />
      ))}
      <input type="hidden" name="expectedTotal" value={total} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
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
              error={state.fieldErrors?.email?.[0]}
              hint="Vous y recevrez votre reçu et le lien de vos fichiers."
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
              name="phone"
              autoComplete="tel"
              inputMode="tel"
              placeholder="77 000 00 00"
              required
              defaultValue={state.values?.phone}
              error={state.fieldErrors?.phone?.[0]}
            />
          </Card>

          <Card aria-labelledby="paiement">
            {/* La clé garde le choix : React vide le formulaire à l'envoi. */}
            <fieldset key={method} className="space-y-3">
              <legend id="paiement" className="mb-3 text-xl font-bold">
                Moyen de paiement
              </legend>
              {methods
                .filter(({ value }) => !onWhatsapp || value !== "carte")
                .map(({ value, label, hint }) => (
                  <label
                    key={value}
                    className="flex min-h-16 items-center gap-4 rounded-2xl border-2 border-transparent bg-panel px-4 py-3 has-checked:border-brand"
                  >
                    <input
                      type="radio"
                      name="method"
                      value={value}
                      defaultChecked={value === method}
                      className="size-5 accent-brand"
                    />
                    <span>
                      <span className="block font-semibold">{label}</span>
                      {!onWhatsapp && (
                        <span className="text-sm text-ink-muted">{hint}</span>
                      )}
                    </span>
                  </label>
                ))}
            </fieldset>
          </Card>
        </div>

        <Card className="space-y-5">
          <OrderSummary items={items} showItems />
          <div role="alert">
            {state.message && !pending && (
              <p className="flex gap-2 rounded-2xl bg-rose-100 p-4 text-sm font-medium text-rose-900">
                <TriangleAlert aria-hidden className="size-5 shrink-0" />
                {state.message}
              </p>
            )}
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {onWhatsapp ? (
              <MessageCircle aria-hidden className="size-5" />
            ) : (
              <Lock aria-hidden className="size-5" />
            )}
            {pending
              ? "Un instant…"
              : onWhatsapp
                ? "Commander"
                : `Payer ${formatFcfa(total)}`}
          </Button>
          <p className="text-sm text-ink-muted">
            {onWhatsapp ? "En commandant" : "En payant"}, vous acceptez les{" "}
            <Link
              href="/conditions-de-vente"
              className="font-medium text-ink underline underline-offset-4"
            >
              conditions de vente
            </Link>
            . Vous pouvez demander un{" "}
            <Link
              href="/remboursements"
              className="font-medium text-ink underline underline-offset-4"
            >
              remboursement
            </Link>{" "}
            pendant sept jours ouvrables si vous n’avez pas téléchargé vos
            fichiers.
          </p>
          <p className="text-sm text-ink-muted">
            {onWhatsapp
              ? "Rien n’est débité maintenant. À l’étape suivante, vous nous écrivez sur WhatsApp et nous vous répondons pour le paiement."
              : "Le paiement se fait sur la page sécurisée du prestataire. Nous ne voyons jamais votre code secret."}
          </p>
          {questionsUrl && (
            <p className="text-sm text-ink-muted">
              Une question avant de payer ?{" "}
              <a
                href={questionsUrl}
                target="_blank"
                rel="noopener"
                className="font-medium text-ink underline underline-offset-4"
              >
                Écrivez-nous sur WhatsApp
              </a>
            </p>
          )}
        </Card>
      </div>
    </form>
  );
}
