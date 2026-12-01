import { useId, type InputHTMLAttributes, type ReactNode } from "react";

type RadioCardProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "id"> & {
  label: string;
  description?: ReactNode;
  /** Why it can't be chosen, e.g. "This policy is not active" (S3). */
  note?: string;
};

/** A real radio button drawn as a card: keyboard and screen readers work as normal. */
export function RadioCard({ label, description, note, disabled, ...rest }: RadioCardProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={[
        "flex min-h-11 items-start gap-3 rounded-card border bg-surface p-4",
        disabled
          ? "cursor-not-allowed border-border opacity-60"
          : "cursor-pointer border-border has-[:checked]:border-2 has-[:checked]:border-action",
      ].join(" ")}
    >
      <input
        id={id}
        type="radio"
        disabled={disabled}
        className="mt-1 size-5 shrink-0 accent-action"
        {...rest}
      />
      <span className="flex flex-col gap-0.5">
        <span className="font-semibold">{label}</span>
        {description && <span className="text-sm text-muted">{description}</span>}
        {note && <span className="text-sm font-semibold text-warning">{note}</span>}
      </span>
    </label>
  );
}
