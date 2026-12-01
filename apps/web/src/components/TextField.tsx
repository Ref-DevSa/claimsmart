import type { InputHTMLAttributes } from "react";
import { FieldFrame, inputClasses, useFieldIds, type FieldFrameProps } from "./FormField";

type TextFieldProps = FieldFrameProps & Omit<InputHTMLAttributes<HTMLInputElement>, "id">;

/** Text, date and number inputs, 48 px tall (S10). */
export function TextField({
  label,
  helper,
  error,
  aside,
  className = "",
  ...input
}: TextFieldProps) {
  const { inputId, describedId } = useFieldIds();
  const hasMessage = Boolean(error || helper);
  return (
    <FieldFrame
      label={label}
      helper={helper}
      error={error}
      aside={aside}
      inputId={inputId}
      describedId={describedId}
    >
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={hasMessage ? describedId : undefined}
        className={`h-12 ${inputClasses(error)} ${className}`}
        {...input}
      />
    </FieldFrame>
  );
}
