import { formatRand } from "@claimsmart/shared";

/** Cents shown the South African way, "R 12 345,67", with numbers that line up in columns. */
export function AmountDisplay({ cents, className = "" }: { cents: number; className?: string }) {
  return <span className={`whitespace-nowrap tabular-nums ${className}`}>{formatRand(cents)}</span>;
}
