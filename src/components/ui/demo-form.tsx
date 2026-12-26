"use client";

import { Info } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";

type DemoFormProps = Omit<ComponentProps<"form">, "onSubmit" | "method"> & {
  /** Message affiché à la place de l'envoi. */
  notice: ReactNode;
};

/**
 * Formulaire de la phase 1 : rien n'est envoyé.
 * method="post" évite qu'un mot de passe se retrouve dans l'adresse si le
 * formulaire est validé avant le chargement de JavaScript.
 */
export function DemoForm({ notice, children, ...props }: DemoFormProps) {
  const [submitted, setSubmitted] = useState(false);
  return (
    <form
      method="post"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
      {...props}
    >
      {children}
      <div role="status">
        {submitted && (
          <p className="mt-4 flex gap-2 rounded-2xl bg-accent-soft p-4 text-sm font-medium text-accent">
            <Info aria-hidden className="size-5 shrink-0" />
            <span>{notice}</span>
          </p>
        )}
      </div>
    </form>
  );
}
