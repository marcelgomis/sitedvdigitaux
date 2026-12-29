import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { Question } from "@/lib/aide";

/** Questions à déplier, utilisables sans JavaScript. */
export function QuestionList({ questions }: { questions: Question[] }) {
  return (
    <div className="space-y-2">
      {questions.map(({ question, answer, link }) => (
        <details key={question} className="group rounded-2xl bg-canvas px-5">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDown
              aria-hidden
              className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="max-w-prose space-y-1 pb-4">
            <p>{answer}</p>
            {link && (
              <Link
                href={link.href}
                className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline"
              >
                {link.label}
              </Link>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
