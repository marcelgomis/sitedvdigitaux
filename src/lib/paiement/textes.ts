import { parseEnv } from "@/lib/env";

const online = {
  /** Suit « Paiement par ». */
  methods: "Wave, Orange Money ou carte bancaire",
  intro: "Payez avec Wave, Orange Money ou votre carte.",
  step: "Indiquez votre e-mail et votre téléphone, puis validez sur la page de paiement.",
  secret:
    "Vous payez sur la page du prestataire. Nous ne voyons ni votre code, ni le numéro de votre carte.",
  answer:
    "Wave, Orange Money et la carte bancaire. Le paiement se fait sur la page de notre prestataire : nous ne voyons jamais votre code secret.",
  waiting:
    "Nous vérifions chaque paiement auprès du prestataire. C’est le plus souvent immédiat, mais une confirmation peut prendre un peu de temps. Ne payez pas une deuxième fois : gardez la page de votre commande et revenez la voir.",
  terms:
    "vous vérifiez le total, puis vous payez avec Wave, Orange Money ou une carte bancaire sur la page de notre prestataire de paiement. La vente est conclue quand le prestataire nous confirme que le montant exact a été reçu.",
  privacy: "PayDunya, pour le paiement ;",
};

const onWhatsapp: typeof online = {
  methods: "Wave ou Orange Money",
  intro: "Commandez ici, puis payez avec Wave ou Orange Money sur WhatsApp.",
  step: "Passez commande, puis envoyez-nous le message WhatsApp déjà préparé. Nous vous répondons pour le paiement.",
  secret:
    "Vous payez depuis votre application Wave ou Orange Money. N’envoyez votre code secret à personne, même à nous.",
  answer:
    "Wave et Orange Money. Après votre commande, un bouton ouvre WhatsApp avec un message déjà préparé : nous vous répondons avec les instructions pour payer.",
  waiting:
    "Nous confirmons chaque paiement nous-mêmes, quand l’argent est arrivé. Cela peut prendre du temps, surtout la nuit. Ne payez pas une deuxième fois : écrivez-nous sur WhatsApp avec la référence de votre commande.",
  terms:
    "vous vérifiez le total, puis vous nous écrivez sur WhatsApp pour payer avec Wave ou Orange Money. La vente est conclue quand nous confirmons avoir reçu le montant exact. Une commande impayée est annulée après sept jours.",
  privacy: "WhatsApp, quand vous nous écrivez pour payer une commande ;",
};

/** Vrai quand les clients paient en nous écrivant sur WhatsApp. */
export const paysOnWhatsapp = () =>
  parseEnv(process.env).PAYMENT_PROVIDER === "whatsapp";

/** Phrases qui dépendent de la façon de payer. */
export const getPaymentTexts = () => (paysOnWhatsapp() ? onWhatsapp : online);
