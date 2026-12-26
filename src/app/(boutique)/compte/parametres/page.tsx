import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { DemoForm } from "@/components/ui/demo-form";
import { Field } from "@/components/ui/field";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";

export const metadata: Metadata = { title: "Paramètres" };

export default function SettingsPage() {
  return (
    <>
      <PageTitle title="Paramètres" />
      <Card className="max-w-xl">
        <DemoForm notice="Démonstration : rien n’a été enregistré.">
          <div className="space-y-4">
            <Field
              label="Nom"
              name="name"
              autoComplete="name"
              defaultValue="Awa"
            />
            <Field
              label="Téléphone"
              type="tel"
              name="telephone"
              autoComplete="tel"
            />
            <Button type="submit">Enregistrer</Button>
          </div>
        </DemoForm>
      </Card>
    </>
  );
}
