import { useId, type ReactNode } from "react";
import { AlertCircleIcon } from "./icons";

// The shared frame for every input (PRD 9.3): a visible label above, helper or
// error text below, both linked to the input so screen readers read them.

export interface FieldFrameProps {
  label: string;
  helper?: string;
  error?: string;
  /** Text on the right of the label row, e.g. a character counter. */
  aside?: ReactNode;
}

export function useFieldIds() {
  const id = useId();
  return { inputId: `${id}-input`, describedId: `${id}-description` };
}

export function FieldFrame({
  label,
  helper,
  error,
  aside,
  inputId,
  describedId,
  children,
}: FieldFrameProps & { inputId: string; describedId: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={inputId} className="text-sm font-semibold text-ink">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={describedId} className="flex items-center gap-1.5 text-sm text-danger">
          <AlertCircleIcon size={16} />
          {error}
        </p>
      ) : helper ? (
        <p id={describedId} className="text-sm text-muted">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

export const inputClasses = (error?: string) =>
  [
    "w-full rounded-control border bg-surface px-3 text-base text-ink",
    error ? "border-2 border-danger" : "border-border",
  ].join(" ");
