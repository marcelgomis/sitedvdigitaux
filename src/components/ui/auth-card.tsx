import Link from "next/link";
import type { ReactNode } from "react";
import { PageTitle } from "./page-title";
import { Card, Panel } from "./panel";

type AuthCardProps = {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: { text: string; href: string; label: string };
};

/** Cadre commun des pages de connexion. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: AuthCardProps) {
  return (
    <Panel>
      <div className="mx-auto max-w-md space-y-6 py-4 sm:py-8">
        <PageTitle title={title} description={description} />
        <Card>{children}</Card>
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
