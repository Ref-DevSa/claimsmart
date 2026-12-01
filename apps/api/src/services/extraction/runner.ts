import { ExtractionStatus } from "@claimsmart/shared";
import type { Logger } from "pino";
import { ClaimDocument } from "../../models";
import type { StorageService } from "../storage";
import type { ExtractionService } from "./extractionService";
import { mergeSuggestions } from "./fields";

// Runs extractions in the background (plan 10.3): the upload answers straight
// away with "Pending", the screen checks back every 2 seconds, and this fills in
// the suggestions when the AI answers, or marks the read Failed (BR17).
//
// The runner can ONLY write a document's `extraction` (status, suggestions,
// model, time). It never touches the claim, so the AI can't change a status, a
// decision or the claimed amount (BR11).

export const DEFAULT_EXTRACTION_TIMEOUT_MS = 20_000;

export interface ExtractionRunner {
  start(documentId: string): void;
  /** Resolves when no extraction is running (used by tests). */
  waitForIdle(): Promise<void>;
}

class ExtractionTimeoutError extends Error {
  override name = "ExtractionTimeoutError";
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ExtractionTimeoutError(`No answer after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function createExtractionRunner(options: {
  service: ExtractionService;
  storage: StorageService;
  logger: Logger;
  timeoutMs?: number;
}): ExtractionRunner {
  const { service, storage, logger } = options;
  const timeoutMs = options.timeoutMs ?? DEFAULT_EXTRACTION_TIMEOUT_MS;
  const running = new Set<Promise<void>>();

  async function run(documentId: string) {
    const doc = await ClaimDocument.findById(documentId).lean();
    if (!doc || doc.extraction?.status !== ExtractionStatus.Pending) return;
    // Only THIS attempt may finish the read: a newer retry has a newer startedAt.
    const thisAttempt = {
      _id: doc._id,
      "extraction.status": ExtractionStatus.Pending,
      "extraction.startedAt": doc.extraction.startedAt,
    };
    try {
      const data = await storage.download(doc.blobName);
      const result = await withTimeout(
        service.analyse({
          data,
          mimeType: doc.mimeType,
          fileName: doc.originalFileName,
          docType: doc.docType,
        }),
        timeoutMs,
      );
      await ClaimDocument.updateOne(thisAttempt, {
        $set: {
          "extraction.status": ExtractionStatus.Done,
          "extraction.fields": mergeSuggestions(doc.extraction.fields, result?.fields),
          "extraction.modelId":
            typeof result?.modelId === "string" ? result.modelId.slice(0, 100) : "unknown",
          "extraction.analysedAt": new Date(),
        },
      });
    } catch (error) {
      // Log what went wrong, never the document's content (plan P15).
      logger.warn(
        { documentId, reason: (error as Error).name },
        "Document could not be read automatically",
      );
      await ClaimDocument.updateOne(thisAttempt, {
        $set: { "extraction.status": ExtractionStatus.Failed, "extraction.analysedAt": new Date() },
      });
    }
  }

  return {
    start(documentId) {
      const job: Promise<void> = run(documentId)
        .catch((error) =>
          logger.error({ documentId, reason: (error as Error).name }, "Extraction runner error"),
        )
        .finally(() => running.delete(job));
      running.add(job);
    },
    async waitForIdle() {
      while (running.size > 0) await Promise.allSettled([...running]);
    },
  };
}
