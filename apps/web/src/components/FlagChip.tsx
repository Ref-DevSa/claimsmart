import type { ClaimFlag } from "@claimsmart/shared";
import { FLAG_LABELS } from "../lib/labels";

/** Warnings for the assessor (BR2, BR10, BR16): outlined amber, with words. */
export function FlagChip({ flag }: { flag: ClaimFlag }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-full border border-warning px-2 py-0.5 text-xs font-medium text-warning">
      {FLAG_LABELS[flag]}
    </span>
  );
}
