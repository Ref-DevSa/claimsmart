import type { DocType, ExtractionFieldName } from "@claimsmart/shared";

// One interface for "read this invoice or quote" (PRD F5). Versions:
//   mock                   - fixed answers for the fictional sample documents (now)
//   content-understanding  - Azure Content Understanding in Microsoft Foundry (B11)
//   off                    - always fails, so people type the details themselves (BR17)
//
// The AI only ever SUGGESTS. Its answer is a list of fields with confidence; it
// has no way to name a status, a decision or a confirmed value (BR11, T-SEC-16).

export interface ExtractionInput {
  data: Buffer;
  mimeType: string;
  fileName: string;
  docType: DocType;
}

export interface SuggestedField {
  name: ExtractionFieldName;
  /** supplier/description: text; documentDate: "YYYY-MM-DD"; totalAmount: whole cents. */
  value: string | number | null;
  /** 0 to 1. */
  confidence: number | null;
}

export interface ExtractionResult {
  modelId: string;
  fields: SuggestedField[];
}

export interface ExtractionService {
  analyse(input: ExtractionInput): Promise<ExtractionResult>;
}

/** The service is switched off or not available: people type the details (BR17). */
export class ExtractionUnavailableError extends Error {
  override name = "ExtractionUnavailableError";
}
