import { Button } from "./Button";
import { AlertCircleIcon } from "./icons";

/** PRD 12.2 server error, with "Try again". */
export function ErrorState({
  message = "Something went wrong on our side. Please try again.",
  onRetry,
}: {
  message?: string;
  onRetry?(): void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-card border border-border bg-surface px-6 py-10 text-center"
    >
      <AlertCircleIcon size={28} className="text-danger" />
      <p className="text-base">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
