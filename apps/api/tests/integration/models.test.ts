import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { Claim, ClaimDocument, ClaimEvent, Policy, User, ensureIndexes } from "../../src/models";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

const id = () => new mongoose.Types.ObjectId();

const validUser = () => ({
  entraObjectId: `mock-${id()}`,
  role: "Policyholder" as const,
  fullName: "Test Person",
  email: "test.person@example.com",
});

const validMotorPolicy = (ownerId = id()) => ({
  policyNumber: `MOT-${Math.floor(Math.random() * 1e6)}`,
  ownerId,
  type: "Motor",
  status: "Active",
  coverStart: new Date("2026-03-01"),
  coverEnd: new Date("2027-02-28"),
  sumInsuredCents: 22_000_000,
  excessCents: 500_000,
  glassExcessCents: 100_000,
  insuredItem: { make: "VW", model: "Polo", year: 2019, registration: "CA 123-456" },
});

const validClaim = () => ({
  policyId: id(),
  policyholderId: id(),
  claimType: "MotorWindscreen" as const,
  status: "Draft" as const,
});

const validDocument = () => ({
  claimId: id(),
  docType: "Quote",
  blobName: "a1b2c3d4-random-name",
  originalFileName: "glass-quote.pdf",
  mimeType: "application/pdf",
  sizeBytes: 220_000,
  sha256: "a".repeat(64),
  uploadedBy: id(),
});

// Runs Mongoose validation and returns the names of the fields that failed.
async function invalidPaths(doc: mongoose.Document): Promise<string[]> {
  try {
    await doc.validate();
    return [];
  } catch (error) {
    return Object.keys((error as mongoose.Error.ValidationError).errors);
  }
}

describe("T-DB-1 users", () => {
  it("accepts a valid user", async () => {
    expect(await invalidPaths(new User(validUser()))).toEqual([]);
  });

  it("requires the Entra id, role, name and email", async () => {
    expect((await invalidPaths(new User({}))).sort()).toEqual(
      ["email", "entraObjectId", "fullName", "role"].sort(),
    );
  });

  it("only allows the roles Policyholder and Assessor (BR14)", async () => {
    expect(await invalidPaths(new User({ ...validUser(), role: "Admin" }))).toEqual(["role"]);
  });

  it("rejects a badly formed email", async () => {
    expect(await invalidPaths(new User({ ...validUser(), email: "not-an-email" }))).toEqual([
      "email",
    ]);
  });
});

describe("T-DB-2 policies", () => {
  it("accepts a valid motor policy", async () => {
    expect(await invalidPaths(new Policy(validMotorPolicy()))).toEqual([]);
  });

  it("accepts a valid household policy", async () => {
    const household = {
      ...validMotorPolicy(),
      type: "Household",
      // PRD v0.3: only Motor policies have a glass excess.
      glassExcessCents: undefined,
      insuredItem: { address: "12 Vilakazi Street, Soweto", cover: "Contents" },
    };
    expect(await invalidPaths(new Policy(household))).toEqual([]);
  });

  describe("T-DB-2b glass excess (PRD v0.3)", () => {
    it("motor policies must have one", async () => {
      const bad = { ...validMotorPolicy(), glassExcessCents: undefined };
      expect(await invalidPaths(new Policy(bad))).toEqual(["glassExcessCents"]);
    });

    it("may be R0 (e.g. when the insurer's glass partner is used)", async () => {
      expect(
        await invalidPaths(new Policy({ ...validMotorPolicy(), glassExcessCents: 0 })),
      ).toEqual([]);
    });

    it("must be whole cents and not more than the main excess", async () => {
      expect(
        await invalidPaths(new Policy({ ...validMotorPolicy(), glassExcessCents: 600_000 })),
      ).toEqual(["glassExcessCents"]);
      expect(
        await invalidPaths(new Policy({ ...validMotorPolicy(), glassExcessCents: 10.5 })),
      ).toEqual(["glassExcessCents"]);
    });

    it("household policies must not have one", async () => {
      const bad = {
        ...validMotorPolicy(),
        type: "Household",
        insuredItem: { address: "1 Main Road", cover: "Building" },
      };
      expect(await invalidPaths(new Policy(bad))).toEqual(["glassExcessCents"]);
    });
  });

  it("money must be whole cents above zero", async () => {
    const bad = { ...validMotorPolicy(), sumInsuredCents: 100.5, excessCents: -1 };
    expect((await invalidPaths(new Policy(bad))).sort()).toEqual(
      ["excessCents", "sumInsuredCents"].sort(),
    );
  });

  it("cover must end after it starts", async () => {
    const bad = { ...validMotorPolicy(), coverEnd: new Date("2026-01-01") };
    expect(await invalidPaths(new Policy(bad))).toEqual(["coverEnd"]);
  });

  it("the insured item must match the policy type", async () => {
    const motorWithAddress = {
      ...validMotorPolicy(),
      insuredItem: { address: "1 Main Road", cover: "Building" },
    };
    expect(await invalidPaths(new Policy(motorWithAddress))).toEqual(["insuredItem"]);
  });

  it("only allows the statuses Active, Lapsed and Cancelled", async () => {
    expect(await invalidPaths(new Policy({ ...validMotorPolicy(), status: "Paused" }))).toEqual([
      "status",
    ]);
  });
});

describe("T-DB-3 claims", () => {
  it("accepts a new Draft with no claim number and starts at version 0", async () => {
    const claim = new Claim(validClaim());
    expect(await invalidPaths(claim)).toEqual([]);
    expect(claim.claimNumber).toBeUndefined();
    expect(claim.version).toBe(0);
    expect(claim.claimedAmountCents).toBe(0);
    expect(claim.flags).toEqual([]);
  });

  it("only allows PRD claim types, statuses and flags", async () => {
    const bad = {
      ...validClaim(),
      claimType: "Life",
      status: "Paid",
      flags: ["Suspicious"],
    };
    const paths = await invalidPaths(new Claim(bad));
    expect(paths).toEqual(expect.arrayContaining(["claimType", "status"]));
    expect(paths.some((p) => p.startsWith("flags"))).toBe(true);
  });

  it("claimed amount must be whole cents, zero or more (BR15)", async () => {
    expect(await invalidPaths(new Claim({ ...validClaim(), claimedAmountCents: 12.34 }))).toEqual([
      "claimedAmountCents",
    ]);
  });

  it("claim numbers follow CS-YYYY-NNNNNN (BR3)", async () => {
    expect(await invalidPaths(new Claim({ ...validClaim(), claimNumber: "CS-26-1" }))).toEqual([
      "claimNumber",
    ]);
    expect(
      await invalidPaths(new Claim({ ...validClaim(), claimNumber: "CS-2026-000123" })),
    ).toEqual([]);
  });

  it("incident description is limited to 2 000 characters (BR19)", async () => {
    const bad = { ...validClaim(), incident: { description: "x".repeat(2001) } };
    expect(await invalidPaths(new Claim(bad))).toEqual(["incident.description"]);
  });

  it("a decision needs an outcome, a comment of 10+ characters and who decided", async () => {
    const bad = { ...validClaim(), decision: { outcome: "Approve", comment: "ok" } };
    const paths = await invalidPaths(new Claim(bad));
    expect(paths).toEqual(expect.arrayContaining(["decision.comment", "decision.decidedBy"]));
  });
});

describe("T-DB-4 documents", () => {
  it("accepts a valid document", async () => {
    expect(await invalidPaths(new ClaimDocument(validDocument()))).toEqual([]);
  });

  it("only allows PDF, JPEG and PNG up to 10 MB (BR8)", async () => {
    const bad = {
      ...validDocument(),
      mimeType: "application/zip",
      sizeBytes: 10 * 1024 * 1024 + 1,
    };
    expect((await invalidPaths(new ClaimDocument(bad))).sort()).toEqual(
      ["mimeType", "sizeBytes"].sort(),
    );
  });

  it("stores a SHA-256 fingerprint of 64 hex characters", async () => {
    expect(await invalidPaths(new ClaimDocument({ ...validDocument(), sha256: "abc" }))).toEqual([
      "sha256",
    ]);
  });

  it("extraction confidence is between 0 and 1", async () => {
    const bad = {
      ...validDocument(),
      extraction: {
        status: "Done",
        fields: [{ name: "supplier", suggestedValue: "Demo Glass", confidence: 1.5 }],
      },
    };
    expect(await invalidPaths(new ClaimDocument(bad))).toEqual(["extraction.fields.0.confidence"]);
  });
});

describe("T-DB-5 claim events", () => {
  it("requires claim, actor, role and action", async () => {
    expect((await invalidPaths(new ClaimEvent({}))).sort()).toEqual(
      ["action", "actorId", "actorRole", "claimId"].sort(),
    );
  });
});

describe("T-DB-7 claim events cannot be changed or deleted (BR12)", () => {
  async function anEvent() {
    return ClaimEvent.create({
      claimId: id(),
      actorId: id(),
      actorRole: "Policyholder",
      action: "Submitted",
      fromStatus: "Draft",
      toStatus: "Submitted",
      visibleToPolicyholder: true,
    });
  }

  it("can be created", async () => {
    const event = await anEvent();
    expect(event.createdAt).toBeInstanceOf(Date);
  });

  it.each([
    ["updateOne", () => ClaimEvent.updateOne({}, { comment: "changed" })],
    ["updateMany", () => ClaimEvent.updateMany({}, { comment: "changed" })],
    ["findOneAndUpdate", () => ClaimEvent.findOneAndUpdate({}, { comment: "changed" })],
    ["replaceOne", () => ClaimEvent.replaceOne({}, { comment: "changed" })],
    ["deleteOne", () => ClaimEvent.deleteOne({})],
    ["deleteMany", () => ClaimEvent.deleteMany({})],
    ["findOneAndDelete", () => ClaimEvent.findOneAndDelete({})],
  ])("blocks %s", async (_name, action) => {
    await anEvent();
    await expect(action()).rejects.toThrow(/Claim events cannot be changed or deleted/);
    expect(await ClaimEvent.countDocuments()).toBe(1);
  });

  it("blocks saving a changed event and deleting it through the document", async () => {
    const event = await anEvent();
    event.comment = "changed";
    await expect(event.save()).rejects.toThrow(/Claim events cannot be changed or deleted/);
    await expect(event.deleteOne()).rejects.toThrow(/Claim events cannot be changed or deleted/);
  });
});

describe("T-DB-6 indexes (plan 8.3)", () => {
  async function indexKeys(collection: string) {
    const indexes = await mongoose.connection.db!.collection(collection).indexes();
    return indexes.map((i) => ({ key: i.key, unique: Boolean(i.unique) }));
  }

  it("creates every index in plan Section 8.3", async () => {
    await ensureIndexes();
    expect(await indexKeys("users")).toContainEqual({ key: { entraObjectId: 1 }, unique: true });
    expect(await indexKeys("policies")).toEqual(
      expect.arrayContaining([
        { key: { ownerId: 1 }, unique: false },
        { key: { policyNumber: 1 }, unique: true },
      ]),
    );
    expect(await indexKeys("claims")).toEqual(
      expect.arrayContaining([
        { key: { policyholderId: 1, updatedAt: -1 }, unique: false },
        { key: { status: 1, submittedAt: 1 }, unique: false },
        { key: { claimNumber: 1 }, unique: true },
        { key: { policyId: 1, "incident.date": 1 }, unique: false },
      ]),
    );
    expect(await indexKeys("documents")).toContainEqual({ key: { claimId: 1 }, unique: false });
    expect(await indexKeys("claimevents")).toContainEqual({
      key: { claimId: 1, createdAt: 1 },
      unique: false,
    });
  });

  it("refuses two claims with the same claim number, but allows many Drafts without one", async () => {
    await Claim.create([validClaim(), validClaim()]);
    await Claim.create({ ...validClaim(), claimNumber: "CS-2026-000001" });
    await expect(Claim.create({ ...validClaim(), claimNumber: "CS-2026-000001" })).rejects.toThrow(
      /duplicate key/,
    );
  });

  it("refuses two users with the same Entra id", async () => {
    const user = validUser();
    await User.create(user);
    await expect(User.create({ ...user, email: "other@example.com" })).rejects.toThrow(
      /duplicate key/,
    );
  });
});
