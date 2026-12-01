import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { ClaimDocument } from "../models";
import type { StorageService } from "../services/storage";

// Plan question 20g: puts the fictional fixture file behind every seeded document
// (blob names "seed/<file>"), so previews (M1) and the assessor's document viewer
// (S8) work in the demo. Also records each file's real size and fingerprint.
// Memory storage forgets files on restart, so the API calls this at every start.

const FIXTURES = new URL("../../../../fixtures/documents/", import.meta.url);

export async function storeSeedFiles(storage: StorageService): Promise<number> {
  const documents = await ClaimDocument.find({ blobName: /^seed\// }).lean();
  let stored = 0;
  for (const doc of documents) {
    const file = new URL(doc.blobName.slice("seed/".length), FIXTURES);
    if (!existsSync(file)) continue; // run `npm run fixtures` to create the files
    const bytes = readFileSync(file);
    await storage.upload(doc.blobName, bytes, doc.mimeType);
    await ClaimDocument.updateOne(
      { _id: doc._id },
      {
        $set: { sizeBytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") },
      },
    );
    stored++;
  }
  return stored;
}
