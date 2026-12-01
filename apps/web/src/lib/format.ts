import { formatDate, formatRand, type ExtractionFieldName } from "@claimsmart/shared";
import type { FieldValue, Policy } from "../api/types";

// How things read on screen (PRD 8 designs). Dates and times in South African time.

const SA_DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Johannesburg",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** "2026-11-21T06:30:00Z" → "21 Nov 2026, 08:30" (SAST). */
export function formatDateTime(iso: string): string {
  return SA_DATE_TIME.format(new Date(iso)).replace(" at ", ", ");
}

export const formatOptionalDate = (date: string | null) =>
  date ? formatDate(date) : "No date yet";

/** "Motor · MOT-100234" or "Household contents · HHC-200871". */
export function policyLabel(policy: Policy): string {
  const kind =
    "cover" in policy.insuredItem ? `Household ${policy.insuredItem.cover.toLowerCase()}` : "Motor";
  return `${kind} · ${policy.policyNumber}`;
}

/** "2019 Volkswagen Polo · CA 123-456" or "12 Vilakazi Street, Soweto". */
export function insuredItemText(policy: Policy): string {
  const item = policy.insuredItem;
  return "address" in item
    ? item.address
    : `${item.year} ${item.make} ${item.model} · ${item.registration}`;
}

export function excessText(policy: Policy): string {
  const main = `Excess: ${formatRand(policy.excessCents)}`;
  return policy.glassExcessCents !== null
    ? `${main} · Glass excess: ${formatRand(policy.glassExcessCents)}`
    : main;
}

export const FIELD_LABELS: Record<ExtractionFieldName, string> = {
  supplier: "Supplier",
  documentDate: "Document date",
  totalAmount: "Total amount (R)",
  description: "Description",
};

export function displayFieldValue(name: ExtractionFieldName, value: FieldValue): string {
  if (value === null) return "Not found";
  if (name === "totalAmount" && typeof value === "number") return formatRand(value);
  if (name === "documentDate" && typeof value === "string") return formatDate(value);
  return String(value);
}

/** BR10: how sure the AI was, in words. */
export function confidenceWord(confidence: number | null): string {
  if (confidence === null) return "Unknown";
  if (confidence >= 0.9) return "High";
  if (confidence >= 0.8) return "Medium";
  return "Low";
}

export function fileSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
