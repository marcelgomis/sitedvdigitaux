import type { Metadata } from "next";
import { ActionForm } from "@/components/ui/action-form";
import { PageTitle } from "@/components/ui/page-title";
import { Card } from "@/components/ui/panel";
import { requestPasswordReset, updateProfile } from "@/lib/auth/actions";
import { UserOnly } from "@/lib/auth/gates";
import type { CurrentUser } from "@/lib/auth/session";
import { getMyProfile } from "@/lib/compte";

export const metadata: Metadata = { title: "Paramètres" };

export default function SettingsPage() {
  return <UserOnly path="/compte/parametres">{renderSettings}</UserOnly>;
}

async function renderSettings(user: CurrentUser) {
  const profile = await getMyProfile(user);
  return (
    <>
      <PageTitle title="Paramètres" />
      <Card className="max-w-xl space-y-4">
        <h2 className="text-xl font-bold">Mes informations</h2>
        <ActionForm
          action={updateProfile}
          submitLabel="Enregistrer"
          fields={[
            {
              label: "Nom",
              name: "name",
              autoComplete: "name",
              maxLength: 80,
              defaultValue: profile.name,
              required: true,
            },
            {
              label: "Téléphone",
              type: "tel",
              name: "phone",
              autoComplete: "tel",
              defaultValue: profile.phone,
            },
          ]}
        />
      </Card>
      <Card className="max-w-xl space-y-4">
        <h2 className="text-xl font-bold">Mot de passe</h2>
        <p>
          Nous envoyons un lien à{" "}
          <strong className="break-all">{user.email}</strong> pour en choisir un
          nouveau.
        </p>
        <ActionForm
          action={requestPasswordReset}
          hidden={{ email: user.email }}
          submitLabel="Changer mon mot de passe"
          variant="secondary"
          once
        />
      </Card>
    </>
  );
}
