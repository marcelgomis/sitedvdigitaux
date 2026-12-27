import { type ComponentProps, useId } from "react";
import { cn } from "@/lib/cn";

export const controlClass =
  "bg-panel border-line placeholder:text-ink-muted w-full rounded-2xl border px-4 text-base";

export type FieldOption = { value: string; label: string };

type FieldProps = Omit<ComponentProps<"input">, "defaultValue"> & {
  defaultValue?: string;
  /** Zone de texte de ce nombre de lignes, au lieu d'une ligne. */
  rows?: number;
  /** Liste de choix, au lieu d'un texte libre. */
  options?: FieldOption[];
  label: string;
  hint?: string;
  error?: string;
};

export function Field({
  label,
  hint,
  error,
  className,
  rows,
  options,
  ...props
}: FieldProps) {
  const id = useId();
  const describedBy = [error && `${id}-erreur`, hint && `${id}-aide`]
    .filter(Boolean)
    .join(" ");
  const shared = {
    id,
    "aria-describedby": describedBy || undefined,
    "aria-invalid": error ? true : undefined,
    className: cn(
      controlClass,
      rows ? "py-3" : "h-12",
      error && "border-promo-strong",
    ),
  };
  const { name, required, defaultValue, minLength, maxLength } = props;
  let control = <input {...shared} {...props} />;
  if (rows) {
    control = (
      <textarea
        {...shared}
        {...{ name, required, defaultValue, minLength, maxLength, rows }}
      />
    );
  } else if (options) {
    control = (
      // La clé garde le choix : React vide le formulaire après l'envoi.
      <select
        key={defaultValue}
        {...shared}
        {...{ name, required, defaultValue }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {control}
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
