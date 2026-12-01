import { createHash } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { createLogger } from "../../src/logger";
import { Claim, ClaimDocument, ClaimEvent } from "../../src/models";
import { createMemoryStorage, type MemoryStorage } from "../../src/services/storage/memoryStorage";
import { testConfig } from "../helpers/auth";
import { addDocument, authFor, createClaim, createPolicy, createUser } from "../helpers/factories";
import { files } from "../helpers/files";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

let now: Date;
let storage: MemoryStorage;
beforeEach(() => {
  now = new Date();
  storage = createMemoryStorage({ now: () => now });
});

const app = () =>
  createApp({ config: testConfig, logger: createLogger({ level: "silent" }), storage });

async function lerato(status: NonNullable<Parameters<typeof createClaim>[1]>["status"] = "Draft") {
  const user = await createUser("Policyholder", "Lerato Test");
  const policy = await createPolicy(user._id);
  const claim = await createClaim(policy, {
    status,
    claimNumber:
      status === "Draft"
        ? undefined
        : `CS-2026-${String(Math.floor(Math.random() * 1e6)).padStart(6, "0")}`,
  });
  return { user, claim, auth: await authFor(user) };
}

const upload = (claimId: string, auth: string, buffer: Buffer, name: string, docType = "Quote") =>
  request(app())
    .post(`/api/claims/${claimId}/documents`)
    .set("Authorization", auth)
    .field("docType", docType)
    .attach("file", buffer, name);

describe("T-DOC-1 uploading a supporting document (BR8)", () => {
  it.each([
    ["PDF", files.pdf(), "glass-quote.pdf", "application/pdf"],
    ["JPG", files.jpg(), "crack-photo.jpg", "image/jpeg"],
    ["PNG", files.png(), "crack-photo.png", "image/png"],
  ])(
    "accepts a %s and stores it under a random name with its fingerprint",
    async (_kind, buffer, name, mime) => {
      const { claim, auth } = await lerato();
      const res = await upload(claim.id, auth, buffer, name);
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        docType: "Quote",
        originalFileName: name,
        mimeType: mime,
        sizeBytes: buffer.length,
      });
      expect(res.body).not.toHaveProperty("blobName");

      const saved = await ClaimDocument.findById(res.body.id).lean();
      expect(saved!.blobName).toMatch(new RegExp(`^${claim.id}/[0-9a-f-]{36}$`));
      expect(saved!.blobName).not.toContain(name);
      expect(saved!.sha256).toBe(createHash("sha256").update(buffer).digest("hex"));
      expect(Buffer.compare(await storage.download(saved!.blobName), buffer)).toBe(0);
    },
  );

  it("writes a DocumentAdded event (BR12)", async () => {
    const { claim, auth } = await lerato();
    await upload(claim.id, auth, files.pdf(), "glass-quote.pdf");
    const event = await ClaimEvent.findOne({ claimId: claim.id, action: "DocumentAdded" }).lean();
    expect(event).toMatchObject({
      fromStatus: "Draft",
      toStatus: "Draft",
      comment: "Quote: glass-quote.pdf",
    });
  });

  it("refuses a missing document type", async () => {
    const { claim, auth } = await lerato();
    const res = await request(app())
      .post(`/api/claims/${claim.id}/documents`)
      .set("Authorization", auth)
      .attach("file", files.pdf(), "quote.pdf");
    expect(res.status).toBe(400);
  });

  it("refuses a request with no file", async () => {
    const { claim, auth } = await lerato();
    const res = await request(app())
      .post(`/api/claims/${claim.id}/documents`)
      .set("Authorization", auth)
      .field("docType", "Quote");
    expect(res.status).toBe(400);
  });
});

describe("T-SEC-9 upload limits (BR8)", () => {
  it.each([
    ["a ZIP renamed to .pdf", files.zip(), "quote.pdf"],
    ["a program renamed to .pdf (T-EDGE-4)", files.exe(), "invoice.pdf"],
    ["plain text", Buffer.from("just some text"), "notes.txt"],
  ])("T-SEC-9a refuses %s, checking the content not the name", async (_kind, buffer, name) => {
    const { claim, auth } = await lerato();
    const res = await upload(claim.id, auth, buffer, name);
    expect(res.status).toBe(415);
    expect(res.body.error).toEqual({
      code: "FILE_TYPE_NOT_ALLOWED",
      message: "This file type isn't allowed. Please upload a PDF, JPG or PNG.",
    });
    expect(await ClaimDocument.countDocuments()).toBe(0);
  });

  it("T-SEC-9b refuses a file over 10 MB with the PRD message", async () => {
    const { claim, auth } = await lerato();
    const res = await upload(claim.id, auth, files.pdfOfSize(10 * 1024 * 1024 + 1), "big.pdf");
    expect(res.status).toBe(413);
    expect(res.body.error).toEqual({
      code: "FILE_TOO_LARGE",
      message: "This file is bigger than 10 MB. Please upload a smaller file.",
    });
  });

  it("accepts a file of exactly 10 MB", async () => {
    const { claim, auth } = await lerato();
    expect(
      (await upload(claim.id, auth, files.pdfOfSize(10 * 1024 * 1024), "max.pdf")).status,
    ).toBe(201);
  });

  it("T-SEC-9c refuses the 11th document on a claim", async () => {
    const { claim, auth } = await lerato();
    for (let i = 0; i < 10; i++) await addDocument(claim, "Photo");
    const res = await upload(claim.id, auth, files.jpg(), "eleventh.jpg", "Photo");
    expect(res.status).toBe(422);
    expect(res.body.error).toEqual({
      code: "TOO_MANY_FILES",
      message: "You can add up to 10 documents.",
    });
  });

  it("refuses an unknown document type", async () => {
    const { claim, auth } = await lerato();
    expect((await upload(claim.id, auth, files.pdf(), "x.pdf", "Selfie")).status).toBe(400);
  });
});

describe("T-DOC-2 who can upload, and when (BR5, BR13)", () => {
  it("allows uploads on a More info needed claim (the reply, US11)", async () => {
    const { claim, auth } = await lerato("MoreInfoNeeded");
    expect((await upload(claim.id, auth, files.jpg(), "windscreen-full.jpg", "Photo")).status).toBe(
      201,
    );
  });

  it.each(["Submitted", "InReview", "Approved", "Rejected", "Withdrawn"] as const)(
    "refuses uploads on a %s claim (409)",
    async (status) => {
      const { claim, auth } = await lerato(status);
      expect((await upload(claim.id, auth, files.pdf(), "late.pdf")).status).toBe(409);
    },
  );

  it("another policyholder gets 404 and nothing is stored", async () => {
    const { claim } = await lerato();
    const stranger = await authFor(await createUser("Policyholder", "Stranger"));
    expect((await upload(claim.id, stranger, files.pdf(), "x.pdf")).status).toBe(404);
    expect(await ClaimDocument.countDocuments()).toBe(0);
  });

  it("assessors cannot upload (403)", async () => {
    const { claim } = await lerato("Submitted");
    const assessor = await authFor(await createUser("Assessor", "Johan Test"));
    expect((await upload(claim.id, assessor, files.pdf(), "x.pdf")).status).toBe(403);
  });

  it("needs a token (401)", async () => {
    const { claim } = await lerato();
    const res = await request(app())
      .post(`/api/claims/${claim.id}/documents`)
      .field("docType", "Quote")
      .attach("file", files.pdf(), "q.pdf");
    expect(res.status).toBe(401);
  });
});

describe("T-SEC-10 opening a document with a short-lived link (BR8)", () => {
  async function uploaded() {
    const ctx = await lerato();
    const res = await upload(ctx.claim.id, ctx.auth, files.pdf(), "glass-quote.pdf");
    return { ...ctx, docId: res.body.id as string };
  }
  const link = (claimId: string, docId: string, auth: string) =>
    request(app()).get(`/api/claims/${claimId}/documents/${docId}/link`).set("Authorization", auth);

  it("gives the owner a link that opens the file for 5 minutes", async () => {
    const { claim, auth, docId } = await uploaded();
    const res = await link(claim.id, docId, auth);
    expect(res.status).toBe(200);
    expect(new Date(res.body.expiresAt).getTime() - now.getTime()).toBe(5 * 60 * 1000);

    const path = new URL(res.body.url).pathname;
    const file = await request(app()).get(path);
    expect(file.status).toBe(200);
    expect(file.headers["content-type"]).toBe("application/pdf");
    expect(file.headers["content-disposition"]).toContain("glass-quote.pdf");
    // The web app (another origin) may show it in an <iframe>/<img>.
    expect(file.headers["cross-origin-resource-policy"]).toBe("cross-origin");
    // S8 shows PDFs in an <iframe>: only the web app may frame them, no other site.
    expect(file.headers["x-frame-options"]).toBeUndefined();
    expect(file.headers["content-security-policy"]).toContain(
      "frame-ancestors 'self' http://localhost:5173",
    );
  });

  it("the link stops working after 5 minutes with the PRD message", async () => {
    const { claim, auth, docId } = await uploaded();
    const path = new URL((await link(claim.id, docId, auth)).body.url).pathname;
    now = new Date(now.getTime() + 5 * 60 * 1000 + 1000);
    const res = await request(app()).get(path);
    expect(res.status).toBe(403);
    expect(res.body.error).toEqual({
      code: "LINK_EXPIRED",
      message: "This link has expired. Please close and open the document again.",
    });
  });

  it("is read-only: the link cannot be used to change or delete the file", async () => {
    const { claim, auth, docId } = await uploaded();
    const path = new URL((await link(claim.id, docId, auth)).body.url).pathname;
    expect((await request(app()).put(path).send("x")).status).toBe(404);
    expect((await request(app()).delete(path)).status).toBe(404);
  });

  it("another policyholder cannot get a link (404)", async () => {
    const { claim, docId } = await uploaded();
    const stranger = await authFor(await createUser("Policyholder", "Stranger"));
    expect((await link(claim.id, docId, stranger)).status).toBe(404);
  });

  it("a document id from another claim is not found", async () => {
    const a = await uploaded();
    const b = await lerato();
    expect((await link(b.claim.id, a.docId, b.auth)).status).toBe(404);
  });

  it("an assessor can open documents on a submitted claim", async () => {
    const { claim, auth, docId } = await uploaded();
    await Claim.updateOne(
      { _id: claim._id },
      { $set: { status: "Submitted", claimNumber: "CS-2026-123456" } },
    );
    const assessor = await authFor(await createUser("Assessor", "Johan Test"));
    expect((await link(claim.id, docId, assessor)).status).toBe(200);
    expect(auth).toBeTruthy();
  });

  it("a made-up link answers 403", async () => {
    expect((await request(app()).get("/api/files/not-a-real-link")).status).toBe(403);
  });
});

describe("T-DOC-4 deleting a Draft deletes its stored files", () => {
  it("removes the files from storage and the records", async () => {
    const { claim, auth } = await lerato();
    const res = await upload(claim.id, auth, files.pdf(), "q.pdf");
    const blobName = (await ClaimDocument.findById(res.body.id).lean())!.blobName;
    expect(
      (await request(app()).delete(`/api/claims/${claim.id}`).set("Authorization", auth)).status,
    ).toBe(204);
    await expect(storage.download(blobName)).rejects.toThrow(/not found/i);
    expect(await ClaimDocument.countDocuments({ claimId: claim.id })).toBe(0);
  });
});
