import { describe, expect, it } from "vitest";
import { ClaimDocument } from "../../src/models";
import { seedDatabase } from "../../src/seed/seed";
import { storeSeedFiles } from "../../src/seed/seedFiles";
import { createMemoryStorage } from "../../src/services/storage/memoryStorage";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

// Plan question 20g: every seeded document has a real (fictional) file behind it,
// so the assessor's document viewer (S8) and the policyholder's preview (M1) work.
describe("seeded documents have files", () => {
  it("stores a fixture file for every seeded document, of the right type", async () => {
    await seedDatabase();
    const storage = createMemoryStorage();
    const stored = await storeSeedFiles(storage);
    const documents = await ClaimDocument.find().lean();
    expect(stored).toBe(documents.length);
    for (const doc of documents) {
      const bytes = await storage.download(doc.blobName);
      expect(bytes.length).toBe(doc.sizeBytes);
      const head = bytes.subarray(0, 4).toString("latin1");
      if (doc.mimeType === "application/pdf") expect(head).toBe("%PDF");
      if (doc.mimeType === "image/png") expect(bytes.subarray(1, 4).toString("latin1")).toBe("PNG");
    }
  });

  it("seeded photos are PNG images", async () => {
    await seedDatabase();
    const photos = await ClaimDocument.find({ docType: "Photo" }).lean();
    expect(photos.length).toBeGreaterThan(0);
    expect(
      photos.every((p) => p.mimeType === "image/png" && p.originalFileName.endsWith(".png")),
    ).toBe(true);
  });
});
