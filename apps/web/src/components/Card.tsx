import type { HTMLAttributes } from "react";

/** White surface, 12 px corners, 1 px border, no heavy shadow (S10). */
export function Card({ className = "", ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-card border border-border bg-surface p-4 ${className}`} {...rest} />
  );
}
