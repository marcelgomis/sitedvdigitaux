import { getSeller } from "@/lib/vendeur";

/** Identité et coordonnées du vendeur. Une ligne non remplie n'apparaît pas. */
export function SellerDetails() {
  const { name, address, email, phone, ninea, whatsapp, whatsappUrl } =
    getSeller();
  const rows = [
    { label: "Vendeur", value: name },
    { label: "Adresse", value: address },
    { label: "NINEA", value: ninea },
    { label: "E-mail", value: email, href: `mailto:${email}` },
    {
      label: "Téléphone",
      value: phone,
      href: `tel:${phone?.replace(/[^\d+]/g, "")}`,
    },
    { label: "WhatsApp", value: whatsapp, href: whatsappUrl },
  ].filter(({ value }) => value);

  if (rows.length === 0) {
    // Impossible en production : la configuration l'exige.
    return (
      <p className="rounded-2xl bg-canvas p-5">
        La boutique n’est pas encore ouverte. Les coordonnées du vendeur
        s’afficheront ici.
      </p>
    );
  }
  return (
    <dl className="grid gap-x-6 gap-y-4 rounded-2xl bg-canvas p-5 sm:grid-cols-[8rem_1fr]">
      {rows.map(({ label, value, href }) => (
        <div key={label} className="contents">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="-mt-3 font-medium wrap-break-word whitespace-pre-line sm:mt-0">
            {href ? (
              <a href={href} className="underline underline-offset-4">
                {value}
              </a>
            ) : (
              value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
