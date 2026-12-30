"use client";

import { CircleCheck, TriangleAlert } from "lucide-react";
import type { ComponentProps } from "react";
import { useFormAction } from "@/hooks/use-form-action";
import { type FormState, NOT_SENT } from "@/lib/formulaire";
import { cn } from "@/lib/cn";
import { Button } from "./button";
import { Field } from "./field";

type FieldConfig = { name: string } & Pick<
  ComponentProps<typeof Field>,
  | "label"
  | "type"
  | "autoComplete"
  | "hint"
  | "required"
  | "minLength"
  | "maxLength"
  | "defaultValue"
  | "rows"
  | "options"
>;

type ActionFormProps = {
  action: (previous: FormState, formData: FormData) => Promise<FormState>;
  fields?: FieldConfig[];
  /** Valeurs envoyées sans être affichées. */
  hidden?: Record<string, string>;
  submitLabel: string;
  variant?: ComponentProps<typeof Button>["variant"];
  /** Case à cocher avant une action difficile à annuler. */
  confirm?: string;
  /** Remplace le formulaire par le message de réussite. */
  once?: boolean;
};

const initialState: FormState = {};

/** Formulaire relié à une action du serveur, avec ses erreurs. */
export function ActionForm({
  action,
  fields = [],
  hidden = {},
  submitLabel,
  variant,
  once,
  confirm,
}: ActionFormProps) {
  const [state, submit, pending] = useFormAction(
    action,
    initialState,
    (values) => ({ error: NOT_SENT, values }),
  );
  const message = pending ? undefined : (state.error ?? state.success);
  const isDone = once && Boolean(state.success);
  const Icon = state.error ? TriangleAlert : CircleCheck;

  return (
    <form action={submit} className="space-y-4">
      {!isDone && (
        <>
          {Object.entries(hidden).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          {fields.map(({ defaultValue, ...field }) => (
            <Field
              key={field.name}
              {...field}
              defaultValue={state.values?.[field.name] ?? defaultValue}
              error={state.fieldErrors?.[field.name]?.[0]}
            />
          ))}
        </>
      )}
      {confirm && !isDone && (
        <label className="flex gap-3 text-sm">
          <input
            type="checkbox"
            name="confirmation"
            required
            className="size-5 shrink-0 accent-brand"
          />
          {confirm}
        </label>
      )}
      <div role={state.error ? "alert" : "status"}>
        {message && (
          <p
            className={cn(
              "flex gap-2 rounded-2xl p-4 text-sm font-medium",
              state.error
                ? "bg-rose-100 text-rose-900"
                : "bg-emerald-100 text-emerald-900",
            )}
          >
            <Icon aria-hidden className="size-5 shrink-0" />
            <span className="min-w-0 wrap-break-word">{message}</span>
          </p>
        )}
      </div>
      {!isDone && (
        <Button
          type="submit"
          variant={variant}
          disabled={pending}
          className="w-full"
        >
          {pending ? "Un instant…" : submitLabel}
        </Button>
      )}
    </form>
  );
}
