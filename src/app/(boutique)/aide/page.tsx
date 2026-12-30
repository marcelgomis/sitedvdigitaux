import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { Panel } from "@/components/ui/panel";
import { QuestionList } from "@/components/ui/question-list";
import { getHelpSections } from "@/lib/aide";

export const metadata: Metadata = {
  title: "Aide",
  description:
    "Paiement, téléchargement, remboursement : les réponses aux questions fréquentes.",
};

export default function HelpPage() {
  return (
    <Panel>
      <div className="mx-auto max-w-3xl space-y-10 py-2 sm:py-6">
        <div className="space-y-5">
          <PageTitle
            title="Aide"
            description="Vous cherchez un fichier déjà payé ? Le plus rapide est de demander un nouveau lien."
          />
          <div className="flex flex-wrap gap-3">
            <Link href="/suivi" className={buttonClass()}>
              Retrouver ma commande
            </Link>
            <Link href="/contact" className={buttonClass("secondary")}>
              Nous contacter
            </Link>
          </div>
        </div>
        {getHelpSections().map(({ title, questions }) => (
          <section key={title} className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
            <QuestionList questions={questions} />
          </section>
        ))}
      </div>
    </Panel>
  );
}
