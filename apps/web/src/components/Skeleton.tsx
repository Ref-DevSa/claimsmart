/** Grey placeholder blocks while data loads (PRD 8.1 "Loading" state). */
export function Skeleton({ lines = 3, label = "Loading" }: { lines?: number; label?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className="flex flex-col gap-3">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className={`h-16 animate-pulse rounded-card bg-skeleton ${i % 2 ? "w-4/5" : "w-full"}`}
        />
      ))}
    </div>
  );
}
