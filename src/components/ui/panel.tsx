import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Grand panneau blanc posé sur le fond gris. */
export function Panel({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-panel bg-panel p-4 sm:p-6 lg:p-8", className)}
      {...props}
    />
  );
}

/** Bloc gris à l'intérieur d'un panneau blanc. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn("rounded-card bg-canvas p-5 sm:p-6", className)}
      {...props}
    />
  );
}
