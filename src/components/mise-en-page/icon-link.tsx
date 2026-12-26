import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type IconLinkProps = {
  href: string;
  label: string;
  icon: LucideIcon;
  count?: number;
  className?: string;
};

export function IconLink({
  href,
  label,
  icon: Icon,
  count = 0,
  className,
}: IconLinkProps) {
  return (
    <Link
      href={href}
      aria-label={count > 0 ? `${label}, ${count} article(s)` : label}
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-full bg-panel shadow-sm",
        className,
      )}
    >
      <Icon aria-hidden className="size-5" />
      {count > 0 && <CountBadge count={count} className="-top-1 -right-1" />}
    </Link>
  );
}

export function CountBadge({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "absolute grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs font-bold text-white",
        className,
      )}
    >
      {count}
    </span>
  );
}
