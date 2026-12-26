import { type ComponentProps, useId } from "react";
import { cn } from "@/lib/cn";

export const controlClass =
  "bg-panel border-line placeholder:text-ink-muted w-full rounded-2xl border px-4 text-base";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  hint?: string;
};

export function Field({ label, hint, className, ...props }: FieldProps) {
  const id = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-aide` : undefined}
        className={cn(controlClass, "h-12")}
        {...props}
      />
      {hint && (
        <p id={`${id}-aide`} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
