import type { ReactNode } from "react";
import { PageTitle } from "./page-title";
import { Panel } from "./panel";

type TextPageProps = {
  title: string;
  description?: string;
  /** Date de la dernière modification du texte. */
  updated: string;
  children: ReactNode;
};

/** Page de texte : conditions, confidentialité, mentions. */
export function TextPage({
  title,
  description,
  updated,
  children,
}: TextPageProps) {
  return (
    <Panel>
      <article className="mx-auto max-w-2xl space-y-8 py-2 sm:py-6">
        <div className="space-y-3">
          <PageTitle title={title} description={description} />
          <p className="text-sm text-ink-muted">
            Dernière mise à jour : {updated}
          </p>
        </div>
        <div className="space-y-8 leading-relaxed [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_h2]:text-xl [&_h2]:font-bold [&_li]:pl-1 [&_section]:space-y-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
          {children}
        </div>
      </article>
    </Panel>
  );
}
