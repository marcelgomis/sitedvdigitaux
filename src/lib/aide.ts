export type Question = {
  question: string;
  answer: string;
  link?: { href: string; label: string };
};

/** Questions reprises sur la page d'accueil. */
export const mainQuestions: Question[] = [
  {
    question: "Comment vais-je recevoir mon fichier ?",
    answer:
      "Dès que le paiement est confirmé, un bouton de téléchargement s’affiche. Vous recevez aussi un e-mail avec votre reçu et un lien vers vos fichiers.",
  },
  {
    question: "Faut-il créer un compte pour acheter ?",
    answer:
      "Non. Un e-mail et un numéro de téléphone suffisent. Un compte vous permet en plus de retrouver vos achats et vos favoris sur tous vos appareils.",
  },
  {
    question: "Quels moyens de paiement acceptez-vous ?",
    answer:
      "Wave, Orange Money et la carte bancaire. Le paiement se fait sur la page de notre prestataire : nous ne voyons jamais votre code secret.",
  },
  {
    question: "J’ai perdu mon fichier ou mon lien, que faire ?",
    answer:
      "Indiquez l’e-mail de votre achat sur la page de suivi. Vous recevrez un nouveau lien pour vos commandes payées.",
    link: { href: "/suivi", label: "Retrouver ma commande" },
  },
  {
    question: "Puis-je être remboursé ?",
    answer:
      "Oui, pendant sept jours ouvrables, si vous n’avez pas téléchargé vos fichiers. Si un fichier est défectueux ou différent de sa description, nous le corrigeons ou nous vous remboursons, même après le téléchargement.",
    link: { href: "/remboursements", label: "Lire les conditions" },
  },
];

const [receive, account, methods, lost, refund] = mainQuestions;

export const helpSections: { title: string; questions: Question[] }[] = [
  {
    title: "Avant d’acheter",
    questions: [
      account,
      {
        question: "Mon téléphone peut-il ouvrir le fichier ?",
        answer:
          "Le format et la taille sont indiqués sur la fiche de chaque produit. Un PDF s’ouvre sur presque tous les téléphones. Un document Word (DOCX) ou Excel (XLSX) demande une application compatible, et un fichier ZIP doit d’abord être décompressé.",
      },
      {
        question: "Le téléchargement est-il payant ?",
        answer:
          "Non, nous ne facturons rien de plus que le prix affiché. Votre opérateur peut décompter les données utilisées : regardez la taille du fichier et préférez le Wi-Fi pour une vidéo.",
      },
    ],
  },
  {
    title: "Paiement",
    questions: [
      methods,
      {
        question: "J’ai payé, mais ma commande est en attente. Pourquoi ?",
        answer:
          "Nous vérifions chaque paiement auprès du prestataire. C’est le plus souvent immédiat, mais une confirmation peut prendre un peu de temps. Ne payez pas une deuxième fois : gardez la page de votre commande et revenez la voir.",
      },
      {
        question: "Mon paiement a échoué. Ai-je été débité ?",
        answer:
          "Vérifiez d’abord l’historique de votre application Wave ou Orange Money, ou celui de votre banque. Si l’argent est parti, contactez-nous avec la référence de votre commande, qui commence par CMD.",
        link: { href: "/contact", label: "Nous contacter" },
      },
    ],
  },
  {
    title: "Téléchargement",
    questions: [
      receive,
      lost,
      {
        question: "Le téléchargement s’est interrompu.",
        answer:
          "Appuyez à nouveau sur le bouton de téléchargement depuis votre commande. Vous pouvez télécharger chaque fichier jusqu’à 20 fois par période de 24 heures.",
      },
      {
        question: "Je n’ai pas reçu l’e-mail.",
        answer:
          "Regardez dans vos courriers indésirables. Vous pouvez aussi demander un nouveau lien avec l’e-mail utilisé pour l’achat. Si vous aviez fait une faute dans l’adresse, contactez-nous avec la référence de votre commande.",
        link: { href: "/suivi", label: "Recevoir un nouveau lien" },
      },
    ],
  },
  {
    title: "Après l’achat",
    questions: [
      refund,
      {
        question: "Puis-je partager ou revendre le fichier ?",
        answer:
          "Non. Votre achat vous donne le droit d’utiliser le fichier pour vous-même. Le partager, le publier ou le revendre n’est pas permis.",
        link: { href: "/conditions-de-vente", label: "Lire les conditions" },
      },
      {
        question: "Comment donner mon avis ?",
        answer:
          "Connectez-vous avec l’e-mail de votre achat, puis ouvrez « Mes achats ». Seuls les acheteurs peuvent donner un avis, et nous le lisons avant de le publier.",
        link: { href: "/compte/achats", label: "Ouvrir mes achats" },
      },
    ],
  },
];
