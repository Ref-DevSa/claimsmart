import { useId, type InputHTMLAttributes } from "react";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "id"> & {
  label: string;
  error?: string;
};

/** A 44 px tap area; the label text ticks it too (US9 declaration). */
export function Checkbox({ label, error, ...rest }: CheckboxProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-base">
        <input
          id={id}
          type="checkbox"
          className="mt-0.5 size-5 shrink-0 accent-action"
          aria-invalid={error ? true : undefined}
          {...rest}
        />
        <span>{label}</span>
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
