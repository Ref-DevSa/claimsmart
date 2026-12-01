import { describe, expect, it } from "vitest";
import { createMemoryStorage } from "../../src/services/storage/memoryStorage";

// The in-memory storage used by tests and local development. Its read links
// behave like Azure SAS links: signed, read-only and short-lived.
describe("memory storage", () => {
  it("stores, reads back and deletes a file", async () => {
    const storage = createMemoryStorage();
    await storage.upload("claim-1/abc", Buffer.from("hello"), "application/pdf");
    expect((await storage.download("claim-1/abc")).toString()).toBe("hello");
    await storage.delete("claim-1/abc");
    await expect(storage.download("claim-1/abc")).rejects.toThrow(/not found/i);
  });

  it("deleting a file that doesn't exist is not an error", async () => {
    await expect(createMemoryStorage().delete("nothing-here")).resolves.toBeUndefined();
  });

  it("gives a signed read link that opens the file until it expires", async () => {
    let now = new Date("2026-12-01T10:00:00Z");
    const storage = createMemoryStorage({ now: () => now });
    await storage.upload("claim-1/abc", Buffer.from("quote"), "application/pdf");
    const link = await storage.getReadUrl("claim-1/abc", {
      expiresInSeconds: 300,
      fileName: "quote.pdf",
    });
    expect(link.expiresAt).toEqual(new Date("2026-12-01T10:05:00Z"));

    const token = link.url.split("/").at(-1)!;
    const opened = await storage.openSignedLink(token);
    expect(opened.data.toString()).toBe("quote");
    expect(opened.contentType).toBe("application/pdf");
    expect(opened.fileName).toBe("quote.pdf");

    now = new Date("2026-12-01T10:05:01Z");
    await expect(storage.openSignedLink(token)).rejects.toThrow(/expired/i);
  });

  it("refuses a link that was changed (e.g. to open another file)", async () => {
    const storage = createMemoryStorage();
    await storage.upload("claim-1/abc", Buffer.from("mine"), "application/pdf");
    await storage.upload("claim-2/xyz", Buffer.from("theirs"), "application/pdf");
    const link = await storage.getReadUrl("claim-1/abc", { expiresInSeconds: 300 });
    const [payload, signature] = link.url.split("/").at(-1)!.split(".");
    const forged = JSON.parse(Buffer.from(payload!, "base64url").toString());
    forged.b = "claim-2/xyz";
    const tampered = `${Buffer.from(JSON.stringify(forged)).toString("base64url")}.${signature}`;
    await expect(storage.openSignedLink(tampered)).rejects.toThrow(/invalid/i);
  });
});
