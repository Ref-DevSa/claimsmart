import { useState, type ChangeEvent, type TextareaHTMLAttributes } from "react";
import { FieldFrame, inputClasses, useFieldIds, type FieldFrameProps } from "./FormField";

type TextAreaProps = FieldFrameProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">;

const count = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Free text with a live "142 / 2 000" counter (BR19, S3). */
export function TextArea({
  label,
  helper,
  error,
  maxLength = 2000,
  onChange,
  rows = 5,
  ...rest
}: TextAreaProps) {
  const { inputId, describedId } = useFieldIds();
  const initial = String(rest.value ?? rest.defaultValue ?? "");
  const [length, setLength] = useState(initial.length);
  const currentLength = rest.value !== undefined ? String(rest.value).length : length;

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setLength(event.target.value.length);
    onChange?.(event);
  }

  return (
    <FieldFrame
      label={label}
      helper={helper}
      error={error}
      inputId={inputId}
      describedId={describedId}
      aside={
        <span className="text-sm text-muted tabular-nums" aria-live="polite">
          {count(currentLength)} / {count(maxLength)}
        </span>
      }
    >
      <textarea
        id={inputId}
        rows={rows}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || helper ? describedId : undefined}
        className={`py-3 ${inputClasses(error)}`}
        onChange={handleChange}
        {...rest}
      />
    </FieldFrame>
  );
}
