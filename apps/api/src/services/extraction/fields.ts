import {
  ExtractionFieldName,
  ExtractionStatus,
  LOW_CONFIDENCE_THRESHOLD,
  type DocType,
} from "@claimsmart/shared";
import type { SuggestedField } from "./extractionService";

// Rules about AI-suggested fields, used by the runner, the confirm route and submit.

export const FIELD_NAMES = Object.values(ExtractionFieldName);

/** A read that hasn't finished after this long is treated as Failed (T-EXT-4). */
export const STALE_PENDING_MS = 60_000;

/** BR9: only invoices and quotes are read. */
export const isReadableDocType = (docType: DocType) => docType === "Invoice" || docType === "Quote";

export interface StoredField {
  name: string;
  suggestedValue?: unknown;
  confidence?: number | null;
  confirmedValue?: unknown;
  confirmedAt?: Date | null;
  changedByPolicyholder?: boolean | null;
}

export interface StoredExtraction {
  status: string;
  fields?: StoredField[] | null;
  startedAt?: Date | null;
}

/** The status people see: a Pending read that is too old shows as Failed. */
export function effectiveStatus(extraction: StoredExtraction | null | undefined, now = new Date()) {
  if (!extraction) return null;
  if (
    extraction.status === ExtractionStatus.Pending &&
    extraction.startedAt &&
    now.getTime() - extraction.startedAt.getTime() > STALE_PENDING_MS
  ) {
    return ExtractionStatus.Failed;
  }
  return extraction.status;
}

const isSet = (v: unknown) => v !== undefined && v !== null;

/**
 * AI output is untrusted. Keep only the four known fields, each with a value of
 * the right type and a confidence between 0 and 1; anything else is dropped.
 */
export function sanitiseSuggestions(
  raw: unknown,
): Map<string, { value: unknown; confidence: number | null }> {
  const result = new Map<string, { value: unknown; confidence: number | null }>();
  if (!Array.isArray(raw)) return result;
  for (const item of raw as Array<Partial<SuggestedField>>) {
    const name = item?.name;
    if (!name || !FIELD_NAMES.includes(name) || result.has(name)) continue;
    const value = cleanValue(name, item.value);
    const confidence =
      value !== null &&
      typeof item.confidence === "number" &&
      item.confidence >= 0 &&
      item.confidence <= 1
        ? item.confidence
        : null;
    result.set(name, { value, confidence });
  }
  return result;
}

function cleanValue(name: string, value: unknown): string | number | null {
  if (name === "totalAmount") {
    return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1e12
      ? value
      : null;
  }
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (name === "documentDate") {
    return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(`${text}T00:00:00Z`))
      ? text
      : null;
  }
  const max = name === "supplier" ? 120 : 500;
  return text ? text.slice(0, max) : null;
}

/**
 * New AI suggestions merged with what the person already confirmed: confirmed
 * values are NEVER replaced by the AI (BR11). Always the four fields, in order.
 */
export function mergeSuggestions(existing: StoredField[] | null | undefined, raw: unknown) {
  const suggestions = sanitiseSuggestions(raw);
  return FIELD_NAMES.map((name) => {
    const before = existing?.find((f) => f.name === name);
    const suggestion = suggestions.get(name);
    const suggestedValue = suggestion?.value ?? null;
    const confirmedValue = before?.confirmedValue ?? null;
    return {
      name,
      suggestedValue,
      confidence: suggestion?.confidence ?? null,
      confirmedValue,
      confirmedAt: before?.confirmedAt ?? null,
      changedByPolicyholder:
        isSet(confirmedValue) && isSet(suggestedValue) && confirmedValue !== suggestedValue,
    };
  });
}

/** BR9: every field of a readable document has a confirmed value. */
export function allConfirmed(extraction: StoredExtraction | null | undefined) {
  return FIELD_NAMES.every((name) =>
    isSet(extraction?.fields?.find((f) => f.name === name)?.confirmedValue),
  );
}

/** BR10: any suggestion below 0.80 confidence. */
export function hasLowConfidence(extraction: StoredExtraction | null | undefined) {
  return (extraction?.fields ?? []).some(
    (f) => typeof f.confidence === "number" && f.confidence < LOW_CONFIDENCE_THRESHOLD,
  );
}

export function hasChanges(extraction: StoredExtraction | null | undefined) {
  return (extraction?.fields ?? []).some((f) => f.changedByPolicyholder === true);
}

/** T-EXT-3: the sum of confirmed totals on a claim's invoices and quotes. */
export function confirmedTotal(
  documents: Array<{ docType: DocType; extraction?: StoredExtraction | null }>,
) {
  return documents
    .filter((d) => isReadableDocType(d.docType))
    .reduce((sum, d) => {
      const total = d.extraction?.fields?.find((f) => f.name === "totalAmount")?.confirmedValue;
      return sum + (typeof total === "number" ? total : 0);
    }, 0);
}
