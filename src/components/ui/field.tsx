import { type ComponentProps, useId } from "react";
import { cn } from "@/lib/cn";

export const controlClass =
  "bg-panel border-line placeholder:text-ink-muted w-full rounded-2xl border px-4 text-base";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Field({ label, hint, error, className, ...props }: FieldProps) {
  const id = useId();
  const describedBy = [error && `${id}-erreur`, hint && `${id}-aide`]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={describedBy || undefined}
        aria-invalid={error ? true : undefined}
        className={cn(controlClass, "h-12", error && "border-promo-strong")}
        {...props}
      />
      {error && (
        <p
          id={`${id}-erreur`}
          className="text-sm font-medium text-promo-strong"
        >
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-aide`} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
