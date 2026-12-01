import { useEffect } from "react";
import { CheckIcon } from "./icons";

/** A short success message, read out by screen readers, gone after 3 seconds. */
export function Toast({
  message,
  onDone,
  durationMs = 3000,
}: {
  message: string;
  onDone(): void;
  durationMs?: number;
}) {
  useEffect(() => {
    const timer = setTimeout(onDone, durationMs);
    return () => clearTimeout(timer);
  }, [onDone, durationMs]);

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-center gap-2 rounded-card bg-ink px-4 py-3 text-surface sm:bottom-6"
    >
      <CheckIcon size={18} className="text-st-approved-bg" />
      {message}
    </div>
  );
}
