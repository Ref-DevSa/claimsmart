import { createHash } from "node:crypto";
import {
  amountPayable,
  applicableExcess,
  type ClaimStatus,
  type PolicyType,
} from "@claimsmart/shared";
import mongoose, { type Types } from "mongoose";
import {
  Claim,
  ClaimDocument,
  ClaimEvent,
  Policy,
  User,
  ensureIndexes,
  setClaimNumberCounter,
} from "../models";
import * as data from "./data";

const LOCAL_HOSTS = ["127.0.0.1", "localhost", "[::1]"];

/**
 * Seeding wipes the database. Local databases are fine; anything else (e.g.
 * Cosmos DB in Azure) needs the extra flag --yes-reset-remote so it can't
 * happen by accident.
 */
export function assertSafeToSeed(uri: string, args: string[]): void {
  const host =
    uri
      .replace(/^mongodb(\+srv)?:\/\//, "")
      .split(/[/:?@]/)
      .at(0) ?? "";
  const isLocal = LOCAL_HOSTS.includes(host);
  if (!isLocal && !args.includes("--yes-reset-remote")) {
    throw new Error(
      "Refusing to reset a remote database. If you really mean it, run: npm run seed -- --yes-reset-remote",
    );
  }
}

/** Deletes everything, creates the indexes, then loads the PRD 8.4 demo data. */
export async function seedDatabase(): Promise<void> {
  const db = mongoose.connection.db;
  if (!db) throw new Error("Connect to the database before seeding.");

  // 1. Reset. The raw driver is used because the ClaimEvent model forbids deletes.
  for (const { name } of await db.listCollections().toArray()) {
    await db.collection(name).deleteMany({});
  }

  // 2. Indexes first: Cosmos DB only adds unique indexes to empty collections (plan 8.2).
  await ensureIndexes();

  // 3. Users and policies.
  const userIds = new Map<data.UserKey, Types.ObjectId>();
  for (const { key, ...user } of data.users) {
    const created = await User.create(user);
    userIds.set(key, created._id);
  }
  const userId = (key: data.UserKey) => userIds.get(key)!;

  const policyRecords = new Map<
    data.PolicyKey,
    {
      _id: Types.ObjectId;
      ownerId: Types.ObjectId;
      type: PolicyType;
      excessCents: number;
      glassExcessCents?: number | null;
    }
  >();
  for (const { key, owner, coverStart, coverEnd, ...policy } of data.policies) {
    const created = await Policy.create({
      ...policy,
      ownerId: userId(owner),
      coverStart: new Date(coverStart),
      coverEnd: new Date(coverEnd),
    });
    policyRecords.set(key, {
      _id: created._id,
      ownerId: created.ownerId,
      type: created.type,
      excessCents: created.excessCents,
      glassExcessCents: created.glassExcessCents,
    });
  }

  // 4. Claims, their documents and their audit trail.
  for (const seed of data.claims) {
    const policy = policyRecords.get(seed.policy)!;
    const submittedStep = seed.steps.find((s) => s.action === "Submitted");
    const decision = seed.decision && {
      outcome: seed.decision.outcome,
      reason: seed.decision.reason,
      comment: seed.decision.comment,
      approvedAmountCents: seed.decision.approvedAmountCents,
      amountPayableCents:
        seed.decision.approvedAmountCents === undefined
          ? undefined
          : amountPayable(
              seed.decision.approvedAmountCents,
              applicableExcess(policy, seed.claimType),
            ),
      decidedBy: userId(seed.decision.by),
      decidedAt: new Date(seed.decision.at),
    };

    const claim = await Claim.create({
      claimNumber: seed.seq
        ? `CS-${data.SEED_YEAR}-${String(seed.seq).padStart(6, "0")}`
        : undefined,
      policyId: policy._id,
      policyholderId: policy.ownerId,
      claimType: seed.claimType,
      status: seed.status,
      incident: { ...seed.incident, date: new Date(seed.incident.date) },
      claimedAmountCents: seed.claimedAmountCents,
      flags: seed.flags ?? [],
      assignedAssessorId: seed.assignedTo ? userId(seed.assignedTo) : undefined,
      decision,
      submittedAt: submittedStep ? new Date(submittedStep.at) : undefined,
      version: seed.steps.length - 1,
    });

    for (const doc of seed.documents) {
      const uploadedAt = new Date(submittedStep?.at ?? seed.steps[0]!.at);
      await ClaimDocument.create({
        claimId: claim._id,
        docType: doc.docType,
        // Fixture files arrive with storage in B5; until then these names are placeholders.
        blobName: `seed/${doc.file}`,
        originalFileName: doc.file,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        sha256: createHash("sha256").update(doc.file).digest("hex"),
        uploadedBy: policy.ownerId,
        uploadedAt,
        extraction: doc.fields
          ? {
              status: "Done",
              modelId: "seed-data",
              analysedAt: uploadedAt,
              fields: doc.fields.map((f) => ({
                name: f.name,
                suggestedValue: f.suggested,
                confidence: f.confidence,
                confirmedValue: f.confirmed,
                confirmedAt: f.confirmed === undefined ? undefined : uploadedAt,
                changedByPolicyholder: f.confirmed !== undefined && f.confirmed !== f.suggested,
              })),
            }
          : { status: "Skipped" },
      });
    }

    let fromStatus: ClaimStatus | undefined;
    for (const step of seed.steps) {
      const actor = data.users.find((u) => u.key === step.by)!;
      await ClaimEvent.create({
        claimId: claim._id,
        actorId: userId(step.by),
        actorRole: actor.role,
        action: step.action,
        fromStatus,
        toStatus: step.to,
        comment: step.comment,
        visibleToPolicyholder: step.visibleToPolicyholder ?? true,
        createdAt: new Date(step.at),
      });
      fromStatus = step.to;
    }
  }

  // 5. New claims continue after the seeded claim numbers.
  await setClaimNumberCounter(data.SEED_YEAR, data.LAST_SEEDED_CLAIM_SEQ);
}
