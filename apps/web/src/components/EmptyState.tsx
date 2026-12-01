import { Button } from "./Button";

/** When a list has nothing in it yet, e.g. "You haven't made any claims yet." */
export function EmptyState({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel?: string;
  onAction?(): void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-border bg-surface px-6 py-10 text-center">
      <p className="text-base text-muted">{message}</p>
      {actionLabel && onAction && <Button onClick={onAction}>{actionLabel}</Button>}
    </div>
  );
}
