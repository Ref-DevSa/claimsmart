import type { Config } from "../../config";
import { ExtractionUnavailableError, type ExtractionService } from "./extractionService";
import { createMockExtraction } from "./mockExtraction";

export type { ExtractionService } from "./extractionService";

/** Picks the AI from EXTRACTION_MODE. */
export function createExtractionService(config: Config): ExtractionService {
  if (config.EXTRACTION_MODE === "mock") return createMockExtraction();
  const reason =
    config.EXTRACTION_MODE === "off"
      ? "Document reading is switched off (EXTRACTION_MODE=off)."
      : // B11 adds Azure Content Understanding here, after checking the current
        // Microsoft docs (plan Rule 13).
        "EXTRACTION_MODE=content-understanding is added in build milestone B11.";
  return {
    async analyse() {
      throw new ExtractionUnavailableError(reason);
    },
  };
}
