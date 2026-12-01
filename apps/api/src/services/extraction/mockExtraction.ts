import { todayInSouthAfrica } from "@claimsmart/shared";
import type { ExtractionResult, ExtractionService, SuggestedField } from "./extractionService";

// A pretend AI with fixed answers for the fictional sample documents in
// fixtures/documents/ (npm run fixtures). It recognises them by the line
// "%ClaimSmart-Fixture: <id>" near the top of each PDF. Like a real AI it is
// not always right: it misreads the TV invoice total, with low confidence,
// and cannot read the blurry scan at all. That lets us build and test every
// path (confirm, correct, low confidence, failure) before Azure is connected.

const answer = (
  supplier: string,
  date: string,
  cents: number,
  description: string,
  confidence: [number, number, number, number] = [0.97, 0.95, 0.93, 0.88],
): SuggestedField[] => [
  { name: "supplier", value: supplier, confidence: confidence[0] },
  { name: "documentDate", value: date, confidence: confidence[1] },
  { name: "totalAmount", value: cents, confidence: confidence[2] },
  { name: "description", value: description, confidence: confidence[3] },
];

const ANSWERS: Record<string, SuggestedField[] | "unreadable"> = {
  "glass-quote": answer(
    "Demo Glass Fitment (Pty) Ltd",
    "2026-11-19",
    485_000,
    "Replace windscreen, VW Polo 2019, incl. fitment",
  ),
  "panel-beater-quote": answer(
    "Demo Panelbeaters Sandton CC",
    "2026-11-26",
    1_840_000,
    "Repair and respray rear bumper and boot lid",
  ),
  "plumber-invoice": answer(
    "Demo Plumbing Durban (Pty) Ltd",
    "2026-10-06",
    680_000,
    "Repair burst geyser pipe and replace ceiling board",
  ),
  "roof-repair-quote": answer(
    "Demo Roofing KZN (Pty) Ltd",
    "2026-11-26",
    8_640_000,
    "Replace 14 roof sheets and flashing above garage",
    [0.96, 0.94, 0.9, 0.84],
  ),
  // Misread: the real total is R 12 999,00 (the "9" read as "0").
  "tv-invoice": answer(
    "Demo Electronics Rosebank",
    "2026-11-03",
    1_209_900,
    '55" LED TV',
    [0.96, 0.94, 0.62, 0.81],
  ),
  "laptop-invoice": answer(
    "Demo Computers Menlyn",
    "2026-11-12",
    1_599_900,
    '14" laptop, 16 GB RAM, 512 GB SSD',
    [0.95, 0.93, 0.91, 0.86],
  ),
  "windscreen-quote-sep": answer(
    "Demo Glass Fitment (Pty) Ltd",
    "2026-09-11",
    320_000,
    "Replace windscreen, VW Polo 2019, incl. fitment",
  ),
  "glass-quote-2": answer(
    "Demo Glass Fitment (Pty) Ltd",
    "2026-11-29",
    485_000,
    "Replace windscreen, VW Polo 2019, incl. fitment",
  ),
  "damp-repair-quote": answer(
    "Demo Coastal Builders CC",
    "2026-09-24",
    4_500_000,
    "Damp proofing and replastering of bedroom wall",
  ),
  "unreadable-scan": "unreadable",
};

const MARKER = /%ClaimSmart-Fixture: ([a-z0-9-]+)/;

export function createMockExtraction(): ExtractionService {
  return {
    async analyse({ data }): Promise<ExtractionResult> {
      const id = MARKER.exec(data.subarray(0, 300).toString("latin1"))?.[1];
      const known = id ? ANSWERS[id] : undefined;
      if (known === "unreadable") throw new Error("Mock AI could not read this document");
      if (known) return { modelId: "mock-v1", fields: known };
      // Any other document: a clearly-labelled demo answer with low confidence,
      // so the "please check carefully" path shows up in demos.
      return {
        modelId: "mock-v1",
        fields: answer(
          "Demo supplier (mock AI)",
          todayInSouthAfrica(),
          100_000,
          "Mock AI result: please type the real details",
          [0.55, 0.5, 0.4, 0.3],
        ),
      };
    },
  };
}
