import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { buttonClass } from "./button";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { href: string; label: string };
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-brand-soft text-brand">
        <Icon aria-hidden className="size-7" />
      </span>
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-ink-muted">{description}</p>
      {action && (
        <Link href={action.href} className={buttonClass("primary", "mt-2")}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
