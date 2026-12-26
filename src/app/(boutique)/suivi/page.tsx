import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { DemoForm } from "@/components/ui/demo-form";
import { Field } from "@/components/ui/field";
import { PageTitle } from "@/components/ui/page-title";
import { Card, Panel } from "@/components/ui/panel";

export const metadata: Metadata = { title: "Suivi de commande" };

export default function TrackingPage() {
  return (
    <Panel>
      <div className="mx-auto max-w-lg space-y-6 py-4">
        <PageTitle
          title="Retrouver une commande"
          description="Indiquez l’e-mail utilisé lors de l’achat. Si une commande existe, vous recevrez un nouveau lien d’accès."
        />
        <Card>
          <DemoForm notice="Démonstration : aucun e-mail n’est envoyé pour le moment.">
            <div className="space-y-4">
              <Field
                label="E-mail"
                type="email"
                name="email"
                autoComplete="email"
                required
              />
              <Button type="submit" className="w-full">
                Recevoir le lien
              </Button>
            </div>
          </DemoForm>
        </Card>
      </div>
    </Panel>
  );
}
