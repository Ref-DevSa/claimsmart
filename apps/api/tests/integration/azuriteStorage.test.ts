import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createBlobStorage } from "../../src/services/storage/blobStorage";
import type { StorageService } from "../../src/services/storage/storageService";
import { startAzurite, type RunningAzurite } from "../helpers/azurite";

// T-DOC-3: the real Blob Storage code, run against Azurite on this computer.
let azurite: RunningAzurite;
let storage: StorageService;

beforeAll(async () => {
  azurite = await startAzurite();
  storage = createBlobStorage({
    connectionString: azurite.connectionString,
    container: "claim-documents",
  });
});

afterAll(async () => {
  await azurite?.stop();
});

describe("T-DOC-3 Blob Storage (Azurite)", () => {
  it("uploads a file and reads back exactly the same bytes", async () => {
    const bytes = Buffer.from("%PDF-1.4 fictional quote");
    await storage.upload("claim-1/file-a", bytes, "application/pdf");
    expect(Buffer.compare(await storage.download("claim-1/file-a"), bytes)).toBe(0);
  });

  it("keeps the container private: the plain file address does not open", async () => {
    await storage.upload("claim-1/private", Buffer.from("secret"), "application/pdf");
    const res = await fetch(`${azurite.blobEndpoint}/claim-documents/claim-1/private`);
    expect(res.ok).toBe(false);
  });

  it("gives a read-only link (SAS) that opens the file with the right type and name", async () => {
    await storage.upload("claim-1/file-b", Buffer.from("photo"), "image/jpeg");
    const link = await storage.getReadUrl("claim-1/file-b", {
      expiresInSeconds: 300,
      fileName: "crack-photo.jpg",
    });
    const res = await fetch(link.url);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("content-disposition")).toContain("crack-photo.jpg");
    expect(await res.text()).toBe("photo");

    // Read-only: the same link cannot overwrite the file.
    const write = await fetch(link.url, {
      method: "PUT",
      headers: { "x-ms-blob-type": "BlockBlob" },
      body: "overwritten",
    });
    expect(write.ok).toBe(false);
    expect((await storage.download("claim-1/file-b")).toString()).toBe("photo");
  });

  it("an expired link no longer opens the file", async () => {
    await storage.upload("claim-1/file-c", Buffer.from("old"), "application/pdf");
    const link = await storage.getReadUrl("claim-1/file-c", { expiresInSeconds: -60 });
    expect((await fetch(link.url)).status).toBe(403);
  });

  it("deletes a file, and deleting it again is not an error", async () => {
    await storage.upload("claim-1/file-d", Buffer.from("bye"), "application/pdf");
    await storage.delete("claim-1/file-d");
    await expect(storage.download("claim-1/file-d")).rejects.toThrow();
    await expect(storage.delete("claim-1/file-d")).resolves.toBeUndefined();
  });
});
