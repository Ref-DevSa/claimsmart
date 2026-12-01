import type { SelectHTMLAttributes } from "react";
import { FieldFrame, inputClasses, useFieldIds, type FieldFrameProps } from "./FormField";

type SelectProps = FieldFrameProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
    options: Array<{ value: string; label: string }>;
  };

export function Select({ label, helper, error, options, ...rest }: SelectProps) {
  const { inputId, describedId } = useFieldIds();
  return (
    <FieldFrame
      label={label}
      helper={helper}
      error={error}
      inputId={inputId}
      describedId={describedId}
    >
      <select
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helper ? describedId : undefined}
        className={`h-12 ${inputClasses(error)}`}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldFrame>
  );
}
