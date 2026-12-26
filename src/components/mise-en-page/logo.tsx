import { Zap } from "lucide-react";
import Link from "next/link";
import { site } from "@/lib/site";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex min-h-11 min-w-0 items-center gap-2 font-bold tracking-tight sm:text-lg"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand text-white">
        <Zap aria-hidden className="size-5" />
      </span>
      <span className="truncate">{site.name}</span>
    </Link>
  );
}
