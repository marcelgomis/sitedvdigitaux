import { site } from "@/lib/site";

export type EmailContent = { subject: string; text: string; html: string };

type Message = {
  subject: string;
  intro: string;
  action: string;
  link: string;
  /** Que faire si on n'a rien demandé. */
  ignore: string;
};

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const EXPIRY = "Ce lien fonctionne une seule fois, pendant une heure.";

function build({
  subject,
  intro,
  action,
  link,
  ignore,
}: Message): EmailContent {
  const href = escapeHtml(link);
  return {
    subject,
    text: `Bonjour,\n\n${intro}\n\n${action} :\n${link}\n\n${EXPIRY}\n${ignore}\n\n${site.name}\n`,
    html: `<!doctype html>
<html lang="fr">
<body style="margin:0;padding:24px;background:#f5f5f5;color:#171717;font-family:Arial,sans-serif;font-size:16px;line-height:1.5">
<div style="max-width:480px;margin:0 auto;padding:32px;background:#ffffff;border-radius:24px">
<p style="margin:0 0 24px;font-size:20px;font-weight:bold">ZENTRO<span style="color:#c2410c">sn</span></p>
<p>Bonjour,</p>
<p>${intro}</p>
<p style="margin:28px 0"><a href="${href}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#c2410c;color:#ffffff;font-weight:bold;text-decoration:none">${action}</a></p>
<p style="font-size:14px;color:#525252">${EXPIRY} ${ignore}</p>
<p style="font-size:14px;color:#525252">Si le bouton ne marche pas, copiez cette adresse dans votre navigateur :<br><span style="word-break:break-all">${href}</span></p>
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
      action: "Confirmer mon adresse",
      link,
      ignore: "Si vous n’avez rien demandé, ignorez cet e-mail.",
    }),
  compteExistant: (link: string) =>
    build({
      subject: `Vous avez déjà un compte ${site.name}`,
      intro:
        "Une inscription a été demandée avec votre adresse, mais vous avez déjà un compte. Si vous ne connaissez plus votre mot de passe, vous pouvez en choisir un nouveau.",
      action: "Choisir un nouveau mot de passe",
      link,
      ignore:
        "Sinon, ignorez cet e-mail : votre mot de passe actuel reste valable.",
    }),
  motDePasse: (link: string) =>
    build({
      subject: "Choisissez un nouveau mot de passe",
      intro: `Un nouveau mot de passe a été demandé pour votre compte ${site.name}.`,
      action: "Choisir un nouveau mot de passe",
      link,
      ignore:
        "Si vous n’avez rien demandé, ignorez cet e-mail : votre mot de passe actuel reste valable.",
    }),
};
