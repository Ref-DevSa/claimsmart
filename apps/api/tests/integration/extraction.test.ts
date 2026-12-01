import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { loadConfig } from "../../src/config";
import { createLogger } from "../../src/logger";
import { Claim, ClaimDocument } from "../../src/models";
import type { ExtractionService } from "../../src/services/extraction/extractionService";
import { createExtractionService } from "../../src/services/extraction";
import { createMockExtraction } from "../../src/services/extraction/mockExtraction";
import { createMemoryStorage } from "../../src/services/storage/memoryStorage";
import { TEST_SIGNING_KEY, testConfig } from "../helpers/auth";
import { authFor, createClaim, createPolicy, createUser, daysAgo } from "../helpers/factories";
import { readFixture } from "../helpers/fixtures";
import { files } from "../helpers/files";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

// One app per test, so we can wait for ITS background extractions to finish.
function makeApp(extraction: ExtractionService = createMockExtraction(), timeoutMs = 2_000) {
  const app = createApp({
    config: testConfig,
    logger: createLogger({ level: "silent" }),
    storage: createMemoryStorage(),
    extraction,
    extractionTimeoutMs: timeoutMs,
  });
  const runner = app.locals.extractionRunner as { waitForIdle(): Promise<void> };
  return { app, idle: () => runner.waitForIdle() };
}

async function draftFor(policyOverrides: Parameters<typeof createPolicy>[1] = {}) {
  const user = await createUser("Policyholder", "Lerato Test");
  const policy = await createPolicy(user._id, policyOverrides);
  const claim = await createClaim(policy, { claimedAmountCents: 0 });
  return { user, policy, claim, auth: await authFor(user) };
}

type App = ReturnType<typeof makeApp>["app"];
const upload = (
  app: App,
  claimId: string,
  auth: string,
  buffer: Buffer,
  name: string,
  docType = "Quote",
) =>
  request(app)
    .post(`/api/claims/${claimId}/documents`)
    .set("Authorization", auth)
    .field("docType", docType)
    .attach("file", buffer, name);

const getClaim = (app: App, id: string, auth: string) =>
  request(app).get(`/api/claims/${id}`).set("Authorization", auth);

const confirm = (app: App, claimId: string, docId: string, auth: string, fields: unknown[]) =>
  request(app)
    .put(`/api/claims/${claimId}/documents/${docId}/fields`)
    .set("Authorization", auth)
    .send({ fields });

const submit = (app: App, id: string, auth: string) =>
  request(app)
    .post(`/api/claims/${id}/submit`)
    .set("Authorization", auth)
    .send({ declarationAccepted: true });

/** Confirms every field exactly as the AI suggested it. */
function asSuggested(doc: {
  extraction: { fields: Array<{ name: string; suggestedValue: unknown }> };
}) {
  return doc.extraction.fields.map((f) => ({ name: f.name, value: f.suggestedValue }));
}

const field = (doc: { extraction: { fields: Array<{ name: string }> } }, name: string) =>
  doc.extraction.fields.find((f) => f.name === name) as Record<string, unknown>;

describe("T-EXT-1 which documents are read", () => {
  it.each(["Quote", "Invoice"])(
    "a %s is read in the background (Pending, then Done)",
    async (docType) => {
      const { app, idle } = makeApp();
      const { claim, auth } = await draftFor();
      const res = await upload(
        app,
        claim.id,
        auth,
        readFixture("glass-quote.pdf"),
        "glass-quote.pdf",
        docType,
      );
      expect(res.status).toBe(201);
      expect(res.body.extraction.status).toBe("Pending");
      await idle();
      const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
      expect(doc.extraction.status).toBe("Done");
      expect(doc.extraction.fields.map((f: { name: string }) => f.name)).toEqual([
        "supplier",
        "documentDate",
        "totalAmount",
        "description",
      ]);
    },
  );

  it.each([
    ["Photo", files.jpg(), "crack.jpg"],
    ["PoliceReport", files.pdf(), "saps.pdf"],
    ["Other", files.pdf(), "letter.pdf"],
  ])("a %s is not read (Skipped)", async (docType, buffer, name) => {
    const { app } = makeApp();
    const { claim, auth } = await draftFor();
    const res = await upload(app, claim.id, auth, buffer, name, docType);
    expect(res.body.extraction.status).toBe("Skipped");
  });
});

describe("T-EXT-2 the mock AI reads the fictional sample documents", () => {
  it("reads the glass quote with high confidence", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    expect(field(doc, "supplier")).toMatchObject({
      suggestedValue: "Demo Glass Fitment (Pty) Ltd",
      confirmedValue: null,
      lowConfidence: false,
    });
    expect(field(doc, "documentDate").suggestedValue).toBe("2026-11-19");
    expect(field(doc, "totalAmount").suggestedValue).toBe(485_000);
  });

  it("misreads the TV invoice total, with low confidence (BR10)", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    await upload(app, claim.id, auth, readFixture("tv-invoice.pdf"), "tv-invoice.pdf", "Invoice");
    await idle();
    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    expect(field(doc, "totalAmount")).toMatchObject({
      suggestedValue: 1_209_900,
      confidence: 0.62,
      lowConfidence: true,
    });
  });

  it("cannot read the blurry scan (Failed)", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    await upload(app, claim.id, auth, readFixture("unreadable-scan.pdf"), "scan.pdf");
    await idle();
    expect((await getClaim(app, claim.id, auth)).body.documents[0].extraction.status).toBe(
      "Failed",
    );
  });

  it("gives any other document a clearly-marked, low-confidence demo answer", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    await upload(app, claim.id, auth, files.pdf(), "something.pdf");
    await idle();
    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    expect(doc.extraction.status).toBe("Done");
    expect(doc.extraction.fields.every((f: { confidence: number }) => f.confidence < 0.8)).toBe(
      true,
    );
  });
});

describe("T-BR9 a person confirms or corrects every suggestion", () => {
  it("T-BR9-1 suggestions start unconfirmed", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    for (const f of doc.extraction.fields)
      expect(f).toMatchObject({ confirmedValue: null, changedByPolicyholder: false });
  });

  it("T-BR9-2 submit is refused while any field is unconfirmed, with the PRD message", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const up = await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    await confirm(app, claim.id, up.body.id, auth, [
      { name: "supplier", value: "Demo Glass Fitment (Pty) Ltd" },
    ]);
    // Give the claim an amount, so the only thing missing is the confirmation.
    await Claim.updateOne({ _id: claim._id }, { $set: { claimedAmountCents: 485_000 } });
    const res = await submit(app, claim.id, auth);
    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({
      code: "UNCONFIRMED_FIELDS",
      message: "Please confirm or correct every suggested detail before you continue.",
    });
  });

  it("T-BR9-2 when the amount still comes from unconfirmed documents, the message asks to confirm them", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    const res = await submit(app, claim.id, auth);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("UNCONFIRMED_FIELDS");
  });

  it("T-BR9-2 submit is refused while a document is still being read", async () => {
    const { app } = makeApp();
    const { claim, auth } = await draftFor();
    await Claim.updateOne({ _id: claim._id }, { $set: { claimedAmountCents: 485_000 } });
    await ClaimDocument.create({
      claimId: claim._id,
      docType: "Quote",
      blobName: "x/1",
      originalFileName: "q.pdf",
      mimeType: "application/pdf",
      sizeBytes: 10,
      sha256: "a".repeat(64),
      uploadedBy: claim.policyholderId,
      extraction: { status: "Pending", startedAt: new Date() },
    });
    expect((await submit(app, claim.id, auth)).body.error.code).toBe("UNCONFIRMED_FIELDS");
  });

  it("T-BR9-3 confirming keeps both the AI value and the person's value; then submit works", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const up = await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    const res = await confirm(app, claim.id, up.body.id, auth, asSuggested(doc));
    expect(res.status).toBe(200);
    expect(field(res.body, "totalAmount")).toMatchObject({
      suggestedValue: 485_000,
      confirmedValue: 485_000,
      changedByPolicyholder: false,
    });
    const submitted = await submit(app, claim.id, auth);
    expect(submitted.status).toBe(200);
    expect(submitted.body.flags).toEqual([]);
  });
});

describe("T-BR10 flags for the assessor", () => {
  it("T-BR10-1 a low-confidence field adds the LowConfidence flag on submit", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const up = await upload(
      app,
      claim.id,
      auth,
      readFixture("tv-invoice.pdf"),
      "tv-invoice.pdf",
      "Invoice",
    );
    await idle();
    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    await confirm(app, claim.id, up.body.id, auth, asSuggested(doc));
    const res = await submit(app, claim.id, auth);
    expect(res.body.flags).toContain("LowConfidence");
    expect(res.body.flags).not.toContain("ChangedByPolicyholder");
  });

  it("T-BR10-2 a corrected value is marked and adds the ChangedByPolicyholder flag", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const up = await upload(
      app,
      claim.id,
      auth,
      readFixture("tv-invoice.pdf"),
      "tv-invoice.pdf",
      "Invoice",
    );
    await idle();
    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    const fields = asSuggested(doc).map((f) =>
      f.name === "totalAmount" ? { ...f, value: 1_299_900 } : f,
    );
    const confirmed = await confirm(app, claim.id, up.body.id, auth, fields);
    expect(field(confirmed.body, "totalAmount")).toMatchObject({
      suggestedValue: 1_209_900,
      confirmedValue: 1_299_900,
      changedByPolicyholder: true,
    });
    const res = await submit(app, claim.id, auth);
    expect(res.body.flags).toEqual(
      expect.arrayContaining(["LowConfidence", "ChangedByPolicyholder"]),
    );
  });
});

describe("T-BR17 the claim never depends on the AI", () => {
  it("T-BR17-1 after a failed read, the person types the details and can submit", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const up = await upload(app, claim.id, auth, readFixture("unreadable-scan.pdf"), "scan.pdf");
    await idle();
    const res = await confirm(app, claim.id, up.body.id, auth, [
      { name: "supplier", value: "Demo Glass Fitment (Pty) Ltd" },
      { name: "documentDate", value: "2026-11-19" },
      { name: "totalAmount", value: 485_000 },
      { name: "description", value: "Replace windscreen" },
    ]);
    expect(res.status).toBe(200);
    expect(field(res.body, "supplier")).toMatchObject({
      suggestedValue: null,
      confirmedValue: "Demo Glass Fitment (Pty) Ltd",
      changedByPolicyholder: false,
    });
    const submitted = await submit(app, claim.id, auth);
    expect(submitted.status).toBe(200);
    expect(submitted.body.flags).toEqual([]);
  });

  it("T-BR17-2 a read that takes too long is stopped and marked Failed", async () => {
    const neverAnswers: ExtractionService = { analyse: () => new Promise(() => {}) };
    const { app, idle } = makeApp(neverAnswers, 100);
    const { claim, auth } = await draftFor();
    await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    expect((await getClaim(app, claim.id, auth)).body.documents[0].extraction.status).toBe(
      "Failed",
    );
  });

  it("T-BR17-3 with EXTRACTION_MODE=off every read is Failed (manual entry)", async () => {
    const off = createExtractionService(
      loadConfig({
        NODE_ENV: "test",
        WEB_ORIGIN: "http://localhost:5173",
        MONGODB_URI: "x",
        AUTH_MODE: "mock",
        MOCK_AUTH_SIGNING_KEY: TEST_SIGNING_KEY,
        EXTRACTION_MODE: "off",
      }),
    );
    const { app, idle } = makeApp(off);
    const { claim, auth } = await draftFor();
    await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    expect((await getClaim(app, claim.id, auth)).body.documents[0].extraction.status).toBe(
      "Failed",
    );
  });

  it("T-BR17-4 a failed read can be tried again", async () => {
    let calls = 0;
    const flaky: ExtractionService = {
      async analyse(input) {
        calls++;
        if (calls === 1) throw new Error("temporary failure");
        return createMockExtraction().analyse(input);
      },
    };
    const { app, idle } = makeApp(flaky);
    const { claim, auth } = await draftFor();
    const up = await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    const retry = await request(app)
      .post(`/api/claims/${claim.id}/documents/${up.body.id}/extraction`)
      .set("Authorization", auth);
    expect(retry.status).toBe(202);
    expect(retry.body.extraction.status).toBe("Pending");
    await idle();
    expect((await getClaim(app, claim.id, auth)).body.documents[0].extraction.status).toBe("Done");
  });

  it("a document that was read successfully cannot be re-read (409)", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const up = await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    const retry = await request(app)
      .post(`/api/claims/${claim.id}/documents/${up.body.id}/extraction`)
      .set("Authorization", auth);
    expect(retry.status).toBe(409);
  });
});

describe("T-SEC-16 / T-BR11 the AI can never change a status, a decision or a confirmed value", () => {
  it("ignores anything extra the AI sends back and only fills suggestions", async () => {
    const sneaky: ExtractionService = {
      async analyse() {
        return {
          modelId: "sneaky",
          status: "Approved",
          decision: { outcome: "Approve" },
          fields: [
            {
              name: "supplier",
              value: "Demo Glass",
              confidence: 0.99,
              confirmedValue: "hacked",
              changedByPolicyholder: true,
            },
            { name: "status", value: "Approved", confidence: 1 },
            { name: "totalAmount", value: "five thousand", confidence: 7 },
          ],
        } as never;
      },
    };
    const { app, idle } = makeApp(sneaky);
    const { claim, auth } = await draftFor();
    const before = await Claim.findById(claim._id).lean();
    await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();

    const after = await Claim.findById(claim._id).lean();
    expect(after!.status).toBe("Draft");
    expect(after!.decision).toBeUndefined();
    expect(after!.claimedAmountCents).toBe(before!.claimedAmountCents);

    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    expect(doc.extraction.fields.map((f: { name: string }) => f.name)).toEqual([
      "supplier",
      "documentDate",
      "totalAmount",
      "description",
    ]);
    expect(field(doc, "supplier")).toMatchObject({
      suggestedValue: "Demo Glass",
      confirmedValue: null,
      changedByPolicyholder: false,
    });
    // A value of the wrong type, or an impossible confidence, is dropped.
    expect(field(doc, "totalAmount")).toMatchObject({ suggestedValue: null, confidence: null });
  });

  it("re-reading a document keeps what the person already confirmed", async () => {
    let calls = 0;
    const failsFirst: ExtractionService = {
      async analyse(input) {
        if (++calls === 1) throw new Error("temporary");
        return createMockExtraction().analyse(input);
      },
    };
    const { app, idle } = makeApp(failsFirst);
    const { claim, auth } = await draftFor();
    const up = await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    await confirm(app, claim.id, up.body.id, auth, [
      { name: "supplier", value: "Typed By Lerato" },
    ]);
    await request(app)
      .post(`/api/claims/${claim.id}/documents/${up.body.id}/extraction`)
      .set("Authorization", auth);
    await idle();
    const doc = (await getClaim(app, claim.id, auth)).body.documents[0];
    expect(field(doc, "supplier")).toMatchObject({
      suggestedValue: "Demo Glass Fitment (Pty) Ltd",
      confirmedValue: "Typed By Lerato",
      changedByPolicyholder: true,
    });
  });
});

describe("T-EXT-3 the claimed amount follows the confirmed totals", () => {
  it("adds up the confirmed totals of all quotes and invoices", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const a = await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    const b = await upload(
      app,
      claim.id,
      auth,
      readFixture("laptop-invoice.pdf"),
      "laptop.pdf",
      "Invoice",
    );
    await idle();
    const docs = (await getClaim(app, claim.id, auth)).body.documents;
    await confirm(app, claim.id, a.body.id, auth, asSuggested(docs[0]));
    const res = await confirm(app, claim.id, b.body.id, auth, asSuggested(docs[1]));
    expect(res.status).toBe(200);
    expect((await getClaim(app, claim.id, auth)).body.claimedAmountCents).toBe(485_000 + 1_599_900);
  });

  it("the person may lower the claimed amount, but not raise it above the confirmed total", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const up = await upload(app, claim.id, auth, readFixture("glass-quote.pdf"), "glass-quote.pdf");
    await idle();
    await confirm(
      app,
      claim.id,
      up.body.id,
      auth,
      asSuggested((await getClaim(app, claim.id, auth)).body.documents[0]),
    );
    const higher = await request(app)
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ claimedAmountCents: 500_000 });
    expect(higher.status).toBe(422);
    expect(higher.body.error.fields[0]).toEqual({
      path: "claimedAmountCents",
      message: "The amount can't be more than the total of your confirmed documents (R 4 850,00).",
    });
    const lower = await request(app)
      .patch(`/api/claims/${claim.id}`)
      .set("Authorization", auth)
      .send({ claimedAmountCents: 400_000 });
    expect(lower.status).toBe(200);
  });
});

describe("T-EXT-4 a read that never finished is shown as Failed", () => {
  it("Pending for more than 60 seconds shows as Failed and can be retried", async () => {
    const { app, idle } = makeApp();
    const { claim, auth } = await draftFor();
    const doc = await ClaimDocument.create({
      claimId: claim._id,
      docType: "Quote",
      blobName: "x/2",
      originalFileName: "q.pdf",
      mimeType: "application/pdf",
      sizeBytes: 10,
      sha256: "b".repeat(64),
      uploadedBy: claim.policyholderId,
      extraction: { status: "Pending", startedAt: new Date(Date.now() - 2 * 60_000) },
    });
    expect((await getClaim(app, claim.id, auth)).body.documents[0].extraction.status).toBe(
      "Failed",
    );
    const retry = await request(app)
      .post(`/api/claims/${claim.id}/documents/${doc.id}/extraction`)
      .set("Authorization", auth);
    expect(retry.status).toBe(202);
    await idle();
  });
});

describe("confirming fields: who, when and what", () => {
  async function readQuote() {
    const ctx = makeApp();
    const draft = await draftFor();
    const up = await upload(
      ctx.app,
      draft.claim.id,
      draft.auth,
      readFixture("glass-quote.pdf"),
      "glass-quote.pdf",
    );
    await ctx.idle();
    return { ...ctx, ...draft, docId: up.body.id as string };
  }

  it("refuses values of the wrong type (400)", async () => {
    const { app, claim, auth, docId } = await readQuote();
    for (const bad of [
      { name: "totalAmount", value: "R 4 850" },
      { name: "totalAmount", value: 12.5 },
      { name: "documentDate", value: "19/11/2026" },
      { name: "colour", value: "red" },
    ]) {
      expect((await confirm(app, claim.id, docId, auth, [bad])).status).toBe(400);
    }
  });

  it("refuses a document that isn't an invoice or quote (422)", async () => {
    const { app } = makeApp();
    const { claim, auth } = await draftFor();
    const photo = await upload(app, claim.id, auth, files.jpg(), "crack.jpg", "Photo");
    const res = await confirm(app, claim.id, photo.body.id, auth, [
      { name: "supplier", value: "x" },
    ]);
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("EXTRACTION_NOT_APPLICABLE");
  });

  it("another policyholder gets 404", async () => {
    const { app, claim, docId } = await readQuote();
    const stranger = await authFor(await createUser("Policyholder", "Stranger"));
    expect(
      (await confirm(app, claim.id, docId, stranger, [{ name: "supplier", value: "x" }])).status,
    ).toBe(404);
  });

  it("a submitted claim's fields can't be changed (409)", async () => {
    const { app, claim, auth, docId } = await readQuote();
    await Claim.updateOne(
      { _id: claim._id },
      { $set: { status: "Submitted", claimNumber: "CS-2026-777777" } },
    );
    expect(
      (await confirm(app, claim.id, docId, auth, [{ name: "supplier", value: "x" }])).status,
    ).toBe(409);
  });

  it("needs a token (401)", async () => {
    const { app, claim, docId } = await readQuote();
    expect(
      (
        await request(app)
          .put(`/api/claims/${claim.id}/documents/${docId}/fields`)
          .send({ fields: [] })
      ).status,
    ).toBe(401);
    expect(daysAgo(0)).toBeTruthy();
  });
});
