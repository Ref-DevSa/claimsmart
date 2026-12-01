import { beforeAll, describe, expect, it } from "vitest";
import { ClaimStatus } from "@claimsmart/shared";
import { Claim, ClaimDocument, ClaimEvent, Policy, User, nextClaimNumber } from "../../src/models";
import { assertSafeToSeed, seedDatabase } from "../../src/seed/seed";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb({ clearAfterEach: false });

beforeAll(async () => {
  await seedDatabase();
});

describe("T-US19-1 seed data (PRD 8.4)", () => {
  it("creates 3 policyholders and 2 assessors, all with @example.com emails", async () => {
    const users = await User.find().lean();
    expect(
      users
        .filter((u) => u.role === "Policyholder")
        .map((u) => u.fullName)
        .sort(),
    ).toEqual(["Anika Pretorius", "Lerato Mokoena", "Sipho Ndlovu"]);
    expect(
      users
        .filter((u) => u.role === "Assessor")
        .map((u) => u.fullName)
        .sort(),
    ).toEqual(["Johan van Wyk", "Naledi Khumalo"]);
    expect(users.every((u) => u.email.endsWith("@example.com"))).toBe(true);
  });

  it("creates Lerato's two policies, Sipho's building policy and Anika's lapsed policy", async () => {
    const policies = await Policy.find()
      .populate<{ ownerId: { fullName: string } }>("ownerId")
      .lean();
    const summary = policies.map((p) => `${p.ownerId.fullName}|${p.type}|${p.status}`).sort();
    expect(summary).toEqual([
      "Anika Pretorius|Motor|Lapsed",
      "Lerato Mokoena|Household|Active",
      "Lerato Mokoena|Motor|Active",
      "Sipho Ndlovu|Household|Active",
    ]);
  });

  it("has at least one claim in every status", async () => {
    const statuses = new Set((await Claim.find().lean()).map((c) => c.status));
    expect([...statuses].sort()).toEqual(Object.values(ClaimStatus).sort());
  });

  it("has every flag at least once", async () => {
    const flags = new Set((await Claim.find().lean()).flatMap((c) => c.flags));
    expect([...flags].sort()).toEqual(
      ["ChangedByPolicyholder", "LateNotification", "LowConfidence", "PossibleDuplicate"].sort(),
    );
  });

  it("gives every submitted claim a claim number and leaves Drafts without one", async () => {
    for (const claim of await Claim.find().lean()) {
      if (claim.status === "Draft") expect(claim.claimNumber).toBeUndefined();
      else expect(claim.claimNumber).toMatch(/^CS-2026-\d{6}$/);
    }
  });

  it("only links claims to policies their policyholder owns, and only to Active policies", async () => {
    for (const claim of await Claim.find().lean()) {
      const policy = await Policy.findById(claim.policyId).lean();
      expect(policy?.ownerId.toString()).toBe(claim.policyholderId.toString());
      expect(policy?.status).toBe("Active");
    }
  });

  it("gives every claim an audit trail that ends in its current status", async () => {
    for (const claim of await Claim.find().lean()) {
      const events = await ClaimEvent.find({ claimId: claim._id }).sort({ createdAt: 1 }).lean();
      expect(events.length).toBeGreaterThan(0);
      expect(events.at(-1)!.toStatus).toBe(claim.status);
    }
  });

  it("adds documents, with AI extraction only on invoices and quotes", async () => {
    const documents = await ClaimDocument.find().lean();
    expect(documents.length).toBeGreaterThanOrEqual(8);
    for (const doc of documents) {
      if (doc.docType === "Invoice" || doc.docType === "Quote") {
        expect(doc.extraction?.status).toBe("Done");
      } else {
        expect(doc.extraction?.status).toBe("Skipped");
      }
    }
  });

  it("shows the AI suggestion and the policyholder's change on the TV claim (S8 design)", async () => {
    const claim = await Claim.findOne({ claimNumber: "CS-2026-000117" }).lean();
    const invoice = await ClaimDocument.findOne({ claimId: claim!._id, docType: "Invoice" }).lean();
    const total = invoice!.extraction!.fields.find((f) => f.name === "totalAmount")!;
    expect(total.suggestedValue).toBe(1_209_900);
    expect(total.confirmedValue).toBe(1_299_900);
    expect(total.changedByPolicyholder).toBe(true);
  });

  it("gives motor policies a glass excess (Lerato R 1 000, Anika R 750)", async () => {
    const motor = await Policy.find({ type: "Motor" }).sort({ policyNumber: 1 }).lean();
    expect(motor.map((p) => [p.policyNumber, p.glassExcessCents])).toEqual([
      ["MOT-100234", 100_000],
      ["MOT-100990", 75_000],
    ]);
  });

  it("works out the approved windscreen claim with the glass excess (BR7)", async () => {
    const claim = await Claim.findOne({ claimNumber: "CS-2026-000098" }).lean();
    expect(claim!.decision).toMatchObject({
      approvedAmountCents: 320_000,
      amountPayableCents: 220_000,
    });
  });

  it("sets the claim number counter so new claims continue after the seed data", async () => {
    expect(await nextClaimNumber(2026)).toBe("CS-2026-000125");
  });

  it("can run twice and ends with the same data (it resets first)", async () => {
    await seedDatabase();
    expect(await User.countDocuments()).toBe(5);
    expect(await Policy.countDocuments()).toBe(4);
  });
});

describe("seed safety", () => {
  it.each(["mongodb://127.0.0.1:27017/claimsmart", "mongodb://localhost:27017/claimsmart"])(
    "allows a local database: %s",
    (uri) => {
      expect(() => assertSafeToSeed(uri, [])).not.toThrow();
    },
  );

  it("refuses a remote database unless --yes-reset-remote is given", () => {
    const remote = "mongodb://demo.mongo.cosmos.azure.com:10255/claimsmart";
    expect(() => assertSafeToSeed(remote, [])).toThrow(/--yes-reset-remote/);
    expect(() => assertSafeToSeed(remote, ["--yes-reset-remote"])).not.toThrow();
  });
});
