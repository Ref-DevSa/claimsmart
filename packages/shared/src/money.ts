import type { ClaimType, PolicyType } from "./enums";

// Money is always whole cents (integers). Rands with decimals only appear on screen.
// Why: 0.1 + 0.2 !== 0.3 in JavaScript; with whole cents, sums are always exact.

/** 1234567 → "R 12 345,67" (South African format: space between thousands, comma for cents). */
export function formatRand(cents: number): string {
  if (!Number.isInteger(cents)) throw new Error("Amounts must be whole cents");
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const rands = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const remainder = (abs % 100).toString().padStart(2, "0");
  return `${sign}R ${rands},${remainder}`;
}

/**
 * What a person typed → cents, or null if it isn't a valid amount.
 * Accepts "R 4 850", "4850,50" and "4850.50". Spaces group thousands; a comma
 * or point (only one) separates up to two cent digits.
 */
export function parseRand(text: string): number | null {
  const cleaned = text.replace(/^\s*R\s*/i, "").replace(/\s/g, "");
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const rands = Number(match[1]);
  const cents = Number((match[2] ?? "0").padEnd(2, "0"));
  return rands * 100 + cents;
}

/** BR7: what the insurer pays. Never less than R0. */
export function amountPayable(approvedCents: number, excessCents: number): number {
  return Math.max(0, approvedCents - excessCents);
}

/** BR7 (PRD v0.3): windscreen claims use the glass excess; everything else the main excess. */
export function applicableExcess(
  policy: { type: PolicyType; excessCents: number; glassExcessCents?: number | null },
  claimType: ClaimType,
): number {
  if (claimType === "MotorWindscreen" && typeof policy.glassExcessCents === "number") {
    return policy.glassExcessCents;
  }
  return policy.excessCents;
}
