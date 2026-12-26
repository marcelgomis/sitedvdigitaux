import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "./button";
import { DemoForm } from "./demo-form";
import { PageTitle } from "./page-title";
import { Card, Panel } from "./panel";

type AuthCardProps = {
  title: string;
  description?: string;
  submitLabel: string;
  children: ReactNode;
  footer?: { text: string; href: string; label: string };
};

/** Cadre commun des pages de connexion. Branché à Supabase en phase 4. */
export function AuthCard({
  title,
  description,
  submitLabel,
  children,
  footer,
}: AuthCardProps) {
  return (
    <Panel>
      <div className="mx-auto max-w-md space-y-6 py-4 sm:py-8">
        <PageTitle title={title} description={description} />
        <Card>
          <DemoForm notice="Démonstration : les comptes seront actifs après la phase 4. Rien n’a été envoyé.">
            <div className="space-y-4">
              {children}
              <Button type="submit" className="w-full">
                {submitLabel}
              </Button>
            </div>
          </DemoForm>
        </Card>
        {footer && (
          <p className="text-center">
            {footer.text}{" "}
            <Link
              href={footer.href}
              className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4"
            >
              {footer.label}
            </Link>
          </p>
        )}
      </div>
    </Panel>
  );
}
