import { createHash, randomUUID } from "node:crypto";
import type { ClaimStatus, ClaimType, DocType, Role } from "@claimsmart/shared";
import { todayInSouthAfrica } from "@claimsmart/shared";
import type { Types } from "mongoose";
import { Claim, ClaimDocument, Policy, User } from "../../src/models";
import { bearer, makeToken } from "./auth";

// Builds fictional test data. Every call makes new, unique records, so tests
// never depend on each other.

/** A date N days before today (South African calendar), as YYYY-MM-DD. */
export function daysAgo(days: number): string {
  const today = todayInSouthAfrica();
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

export async function createUser(role: Role = "Policyholder", name = "Test Person") {
  const id = randomUUID();
  return User.create({
    entraObjectId: `mock-${id}`,
    role,
    fullName: name,
    email: `${id.slice(0, 8)}@example.com`,
  });
}

/** A signed-in "Authorization" header value for this user. */
export async function authFor(user: Awaited<ReturnType<typeof createUser>>) {
  return bearer(
    await makeToken({
      oid: user.entraObjectId,
      roles: [user.role],
      name: user.fullName,
      email: user.email,
    }),
  );
}

type PolicyOverrides = Partial<{
  type: "Motor" | "Household";
  status: "Active" | "Lapsed" | "Cancelled";
  coverStart: string;
  coverEnd: string;
  sumInsuredCents: number;
  excessCents: number;
  glassExcessCents: number;
}>;

export async function createPolicy(ownerId: Types.ObjectId, overrides: PolicyOverrides = {}) {
  const type = overrides.type ?? "Motor";
  return Policy.create({
    policyNumber: `${type === "Motor" ? "MOT" : "HHC"}-${randomUUID().slice(0, 8)}`,
    ownerId,
    type,
    status: overrides.status ?? "Active",
    coverStart: new Date(overrides.coverStart ?? daysAgo(200)),
    coverEnd: new Date(overrides.coverEnd ?? daysAgo(-165)),
    sumInsuredCents: overrides.sumInsuredCents ?? 22_000_000,
    excessCents: overrides.excessCents ?? 500_000,
    glassExcessCents: type === "Motor" ? (overrides.glassExcessCents ?? 100_000) : undefined,
    insuredItem:
      type === "Motor"
        ? { make: "Volkswagen", model: "Polo", year: 2019, registration: "CA 123-456" }
        : { address: "12 Test Street, Soweto", cover: "Contents" },
  });
}

type ClaimOverrides = Partial<{
  claimType: ClaimType;
  status: ClaimStatus;
  claimNumber: string;
  incidentDate: string;
  claimedAmountCents: number;
  description: string;
  sapsCaseNumber: string;
}>;

/** A complete Draft (or other status) claim on this policy. */
export async function createClaim(
  policy: Awaited<ReturnType<typeof createPolicy>>,
  overrides: ClaimOverrides = {},
) {
  return Claim.create({
    policyId: policy._id,
    policyholderId: policy.ownerId,
    claimType:
      overrides.claimType ?? (policy.type === "Motor" ? "MotorWindscreen" : "HouseholdContents"),
    status: overrides.status ?? "Draft",
    claimNumber: overrides.claimNumber,
    incident: {
      date: new Date(overrides.incidentDate ?? daysAgo(3)),
      place: "Randburg",
      description: overrides.description ?? "A stone hit my windscreen on the N1.",
      sapsCaseNumber: overrides.sapsCaseNumber,
    },
    claimedAmountCents: overrides.claimedAmountCents ?? 485_000,
    submittedAt: overrides.status && overrides.status !== "Draft" ? new Date() : undefined,
  });
}

export async function addDocument(
  claim: Awaited<ReturnType<typeof createClaim>>,
  docType: DocType,
) {
  const name = `${docType.toLowerCase()}-${randomUUID().slice(0, 6)}.pdf`;
  return ClaimDocument.create({
    claimId: claim._id,
    docType,
    blobName: randomUUID(),
    originalFileName: name,
    mimeType: "application/pdf",
    sizeBytes: 120_000,
    sha256: createHash("sha256").update(name).digest("hex"),
    uploadedBy: claim.policyholderId,
  });
}
