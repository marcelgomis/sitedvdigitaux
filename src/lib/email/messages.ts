import type { StoredOrder } from "@/lib/commandes/types";
import { formatFcfa } from "@/lib/prix";
import { site } from "@/lib/site";

export type EmailContent = { subject: string; text: string; html: string };

type Action = { label: string; link: string };

type Message = {
  subject: string;
  intro: string;
  /** Lignes d'un reçu. */
  details?: string[];
  actions: Action[];
  /** Durée du lien et que faire si on n'a rien demandé. */
  note: string;
};

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const ONE_HOUR = "Ce lien fonctionne une seule fois, pendant une heure.";
const PERSONAL =
  "Ce lien ouvre vos fichiers pendant 90 jours : ne le partagez pas.";

const button = ({ label, link }: Action) =>
  `<p style="margin:28px 0"><a href="${escapeHtml(link)}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#c2410c;color:#ffffff;font-weight:bold;text-decoration:none">${escapeHtml(label)}</a></p>`;

function build({
  subject,
  intro,
  details = [],
  actions,
  note,
}: Message): EmailContent {
  const list = details
    .map((line) => `<li style="margin:4px 0">${escapeHtml(line)}</li>`)
    .join("");
  const links = actions
    .map(
      ({ link }) =>
        `<br><span style="word-break:break-all">${escapeHtml(link)}</span>`,
    )
    .join("");
  return {
    subject,
    text: [
      "Bonjour,",
      intro,
      ...(details.length > 0
        ? [details.map((line) => `- ${line}`).join("\n")]
        : []),
      ...actions.map(({ label, link }) => `${label} :\n${link}`),
      note,
      `${site.name}\n`,
    ].join("\n\n"),
    html: `<!doctype html>
<html lang="fr">
<body style="margin:0;padding:24px;background:#f5f5f5;color:#171717;font-family:Arial,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:480px;margin:0 auto;padding:32px;background:#ffffff;border-radius:24px">
<p style="margin:0 0 24px;font-size:20px;font-weight:bold">ZENTRO<span style="color:#c2410c">sn</span></p>
<p>Bonjour,</p>
<p>${escapeHtml(intro)}</p>
${list && `<ul style="padding-left:20px">${list}</ul>`}
${actions.map(button).join("\n")}
<p style="font-size:14px;color:#525252">${escapeHtml(note)}</p>
${links && `<p style="font-size:14px;color:#525252">Si un bouton ne marche pas, copiez son adresse dans votre navigateur :${links}</p>`}
</div>
</body>
</html>`,
  };
}

/*
 * Aucun texte saisi par un visiteur n'entre dans ces messages : n'importe qui
 * peut demander un envoi à l'adresse d'un autre.
 */
export const messages = {
  confirmation: (link: string) =>
    build({
      subject: `Confirmez votre compte ${site.name}`,
      intro:
        "Il reste une étape pour créer votre compte : confirmer votre adresse et choisir un mot de passe.",
      actions: [{ label: "Confirmer mon adresse", link }],
      note: `${ONE_HOUR} Si vous n’avez rien demandé, ignorez cet e-mail.`,
    }),
  compteExistant: (link: string) =>
    build({
      subject: `Vous avez déjà un compte ${site.name}`,
      intro:
        "Une inscription a été demandée avec votre adresse, mais vous avez déjà un compte. Si vous ne connaissez plus votre mot de passe, vous pouvez en choisir un nouveau.",
      actions: [{ label: "Choisir un nouveau mot de passe", link }],
      note: `${ONE_HOUR} Sinon, ignorez cet e-mail : votre mot de passe actuel reste valable.`,
    }),
  motDePasse: (link: string) =>
    build({
      subject: "Choisissez un nouveau mot de passe",
      intro: `Un nouveau mot de passe a été demandé pour votre compte ${site.name}.`,
      actions: [{ label: "Choisir un nouveau mot de passe", link }],
      note: `${ONE_HOUR} Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe actuel reste valable.`,
    }),
  recu: ({ reference, items, total }: StoredOrder, link: string) =>
    build({
      subject: `Votre commande ${reference}`,
      intro: `Merci pour votre achat. Le paiement de la commande ${reference} est confirmé et vos fichiers sont prêts.`,
      details: [
        ...items.map(({ title, price }) => `${title} : ${formatFcfa(price)}`),
        `Total payé : ${formatFcfa(total)}`,
      ],
      actions: [{ label: "Télécharger mes fichiers", link }],
      note: `${PERSONAL} Vous pourrez en demander un nouveau sur la page « Suivi de commande ».`,
    }),
  acces: (actions: Action[]) =>
    build({
      subject: "Vos liens d’accès",
      intro: "Voici de nouveaux liens pour ouvrir vos commandes payées.",
      actions,
      note: `${PERSONAL} Si vous n’avez rien demandé, ignorez cet e-mail.`,
    }),
  /** Pour le vendeur. */
  alerte: ({ reference, total }: StoredOrder, link: string) =>
    build({
      subject: `Paiement à vérifier : ${reference}`,
      intro: `Le montant reçu pour la commande ${reference} ne correspond pas aux ${formatFcfa(total)} attendus. Rien n’a été livré.`,
      actions: [{ label: "Voir les paiements à vérifier", link }],
      note: "Comparez avec votre compte chez le prestataire, puis validez ou remboursez la commande.",
    }),
  /** Pour le vendeur. */
  panne: (route: string, digest?: string) =>
    build({
      subject: `Une page de ${site.name} ne fonctionne pas`,
      intro: `Une erreur est survenue sur le site, à l’emplacement ${route}.`,
      details: digest ? [`Code de l’erreur : ${digest}`] : undefined,
      actions: [],
      note: "Le détail est dans Vercel, rubrique « Logs ». Les autres erreurs de l’heure qui suit ne sont pas signalées par e-mail.",
    }),
};
