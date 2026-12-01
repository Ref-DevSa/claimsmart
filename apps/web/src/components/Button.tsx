import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "link";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-action text-surface hover:bg-action-hover",
  secondary: "bg-surface text-action border-2 border-action hover:bg-bg",
  danger: "bg-danger text-surface hover:opacity-90",
  link: "bg-transparent text-action underline-offset-4 hover:underline px-2",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  /** What the button says while busy, e.g. "Submitting…" (PRD 8.2). */
  loadingLabel?: string;
  fullWidth?: boolean;
}

/** PRD 8.3 / S10: 48 px tall, 8 px corners, a clear disabled and loading state. */
export function Button({
  variant = "primary",
  loading = false,
  loadingLabel,
  fullWidth = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        "inline-flex h-12 items-center justify-center gap-2 rounded-control px-5 text-base font-semibold transition-colors",
        isDisabled ? "cursor-not-allowed bg-disabled text-muted border-0" : VARIANTS[variant],
        fullWidth ? "w-full" : "",
        className,
      ].join(" ")}
      {...rest}
    >
      {loading ? (
        <>
          <span
            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
          {loadingLabel ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
