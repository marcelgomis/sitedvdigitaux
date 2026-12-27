import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const tones = {
  digital: "bg-digital text-white",
  promo: "bg-promo text-white",
  accent: "bg-accent-soft text-accent",
  brand: "bg-brand-soft text-brand",
  neutral: "bg-zinc-200 text-zinc-800",
};

type BadgeProps = ComponentProps<"span"> & { tone: keyof typeof tones };

export function Badge({ tone, className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
