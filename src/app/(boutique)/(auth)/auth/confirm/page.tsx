import type { Metadata } from "next";
import { Suspense } from "react";
import { ExpiredLink } from "@/components/compte/expired-link";
import { ActionForm } from "@/components/ui/action-form";
import { AuthCard } from "@/components/ui/auth-card";
import { LoadingLines } from "@/components/ui/loading-lines";
import { confirmLink } from "@/lib/auth/actions";
import { safeNext } from "@/lib/auth/paths";
import { linkSchema } from "@/lib/validation/compte";

export const metadata: Metadata = {
  title: "Confirmer votre adresse",
  // L'adresse contient un jeton : elle ne doit pas être transmise ailleurs.
  referrer: "no-referrer",
};

type ConfirmProps = Pick<PageProps<"/auth/confirm">, "searchParams">;

export default function ConfirmPage({
  searchParams,
}: PageProps<"/auth/confirm">) {
  return (
    <AuthCard title="Confirmer votre adresse">
      <Suspense fallback={<LoadingLines />}>
        <Confirmation searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Confirmation({ searchParams }: ConfirmProps) {
  const params = await searchParams;
  const next = safeNext(params.suite);
  const parsed = linkSchema.safeParse(params);
  if (!parsed.success) return <ExpiredLink next={next} />;
  return (
    <div className="space-y-4">
      <p>
        Touchez le bouton pour confirmer votre adresse, puis choisissez votre
        mot de passe.
      </p>
      <ActionForm
        action={confirmLink}
        hidden={{ ...parsed.data, suite: next }}
        submitLabel="Continuer"
      />
    </div>
  );
}
