import {
  checkIncidentDate,
  ClaimEventAction,
  ClaimFlag,
  ClaimStatus,
  ExtractionStatus,
  claimTypesFor,
  formatDate,
  formatRand,
  isLateNotification,
  missingDocuments,
  nextStatus,
  PolicyStatus,
  Role,
  toDateString,
  todayInSouthAfrica,
  type ClaimAction,
  type CreateClaimInput,
  type UpdateClaimInput,
} from "@claimsmart/shared";
import { isValidObjectId, type Types } from "mongoose";
import type { FieldError } from "../../middleware/errorHandler";
import { Claim, ClaimDocument, ClaimEvent, Policy, User, nextClaimNumber } from "../../models";
import {
  allConfirmed,
  confirmedTotal,
  effectiveStatus,
  hasChanges,
  hasLowConfidence,
  isReadableDocType,
} from "../extraction/fields";
import type { StorageService } from "../storage";
import { toClaimDto, toClaimSummaryDto, toPolicyDto } from "./claimDto";
import { claimChanged, claimNotFound, policyNotFound, ruleBroken } from "./errors";

// All claim business rules for policyholders (PRD 4.4) live here. Routes only
// validate the request shape, call one function, and send back what it returns.

export interface Actor {
  id: string;
  role: Role;
}

// PRD wording (BR2, BR16, 12.2, S3/S5 designs).
const MESSAGES = {
  required: "This field is required.",
  future: "The incident date can't be in the future.",
  outsideCover: (start: string, end: string) =>
    `This date is outside your policy's cover period (${formatDate(start)} to ${formatDate(end)}).`,
  aboveSumInsured: (cents: number) =>
    `The amount can't be more than your sum insured of ${formatRand(cents)}.`,
  late: "You are reporting this more than 30 days after it happened. Your claim can still be submitted, but the assessor may ask why it was reported late.",
  duplicate: (claimNumber: string) =>
    `You already have a claim for this policy on this date (${claimNumber}). Are you sure this is a different incident?`,
  missingDocuments: (labels: string[]) =>
    `Before you can submit, please add: ${labels.join(" and ")}.`,
  emptyReply: "Add a comment or a document before sending.",
  unconfirmed: "Please confirm or correct every suggested detail before you continue.",
  aboveConfirmedTotal: (cents: number) =>
    `The amount can't be more than the total of your confirmed documents (${formatRand(cents)}).`,
};

const EVENT_FOR: Record<ClaimAction, ClaimEventAction> = {
  submit: "Submitted",
  startReview: "ReviewStarted",
  withdraw: "Withdrawn",
  requestMoreInfo: "MoreInfoRequested",
  approve: "Approved",
  reject: "Rejected",
  reply: "ReplyAdded",
};

export type ClaimDoc = NonNullable<Awaited<ReturnType<typeof findClaim>>>;
export type PolicyDoc = NonNullable<Awaited<ReturnType<typeof findPolicyOf>>>;

// ---------- Loading, with ownership built into the query (BR13) ----------

async function findClaim(actor: Actor, id: string) {
  if (!isValidObjectId(id)) return null;
  const filter =
    actor.role === Role.Policyholder
      ? { _id: id, policyholderId: actor.id }
      : { _id: id, status: { $ne: ClaimStatus.Draft } }; // Drafts are private to their owner.
  return Claim.findOne(filter).lean();
}

async function findPolicyOf(claim: { policyId: Types.ObjectId }) {
  return Policy.findById(claim.policyId).lean();
}

/** Loads a claim the actor may see (BR13), with its policy. Throws 404 otherwise. */
export async function loadClaim(actor: Actor, id: string) {
  const claim = await findClaim(actor, id);
  if (!claim) throw claimNotFound();
  const policy = await findPolicyOf(claim);
  if (!policy) throw claimNotFound();
  return { claim, policy };
}

async function documentsOf(claimId: Types.ObjectId) {
  return ClaimDocument.find({ claimId }).sort({ uploadedAt: 1 }).lean();
}

/** The claim as this actor may see it. Assessors also get the people's names (S8). */
export async function dto(actor: Actor, claim: ClaimDoc, policy: PolicyDoc) {
  let people = {};
  if (actor.role === Role.Assessor) {
    const ids = [claim.policyholderId, claim.assignedAssessorId].filter(Boolean);
    const users = await User.find({ _id: { $in: ids } }, { fullName: 1 }).lean();
    const nameOf = (id: unknown) => users.find((u) => u._id.equals(id as Types.ObjectId))?.fullName;
    people = {
      policyholderName: nameOf(claim.policyholderId),
      assignedAssessor: claim.assignedAssessorId
        ? {
            id: claim.assignedAssessorId.toString(),
            name: nameOf(claim.assignedAssessorId) ?? "Unknown",
          }
        : null,
    };
  }
  return toClaimDto(claim, policy, await documentsOf(claim._id), actor.role, people);
}

// ---------- Rule helpers ----------

/** BR15 and T-EXT-3: up to the sum insured, and up to the confirmed documents total. */
function claimedAmountProblem(
  cents: number,
  policy: PolicyDoc,
  documentsTotal: number,
): FieldError | null {
  if (cents > policy.sumInsuredCents) {
    return {
      path: "claimedAmountCents",
      message: MESSAGES.aboveSumInsured(policy.sumInsuredCents),
    };
  }
  if (documentsTotal > 0 && cents > documentsTotal) {
    return { path: "claimedAmountCents", message: MESSAGES.aboveConfirmedTotal(documentsTotal) };
  }
  return null;
}

function coverOf(policy: PolicyDoc) {
  return { coverStart: toDateString(policy.coverStart), coverEnd: toDateString(policy.coverEnd) };
}

function incidentDateProblem(date: string, policy: PolicyDoc, today: string): FieldError | null {
  const cover = coverOf(policy);
  const problem = checkIncidentDate(date, cover, today);
  if (problem === "future") return { path: "incident.date", message: MESSAGES.future };
  if (problem === "outsideCover") {
    return {
      path: "incident.date",
      message: MESSAGES.outsideCover(cover.coverStart, cover.coverEnd),
    };
  }
  return null;
}

/** BR16: another live claim on the same policy for the same incident date. */
async function possibleDuplicateOf(claim: ClaimDoc, date: string) {
  const other = await Claim.findOne({
    _id: { $ne: claim._id },
    policyId: claim.policyId,
    "incident.date": new Date(date),
    status: { $nin: [ClaimStatus.Withdrawn, ClaimStatus.Rejected] },
  }).lean();
  return other ? (other.claimNumber ?? "a draft claim") : null;
}

/**
 * Moves a claim to its next status (PRD 4.3) and writes the Claim event (BR12).
 * The update only succeeds if nobody changed the claim since we read it
 * (same status and version), so two people acting at once can't both win (E2, E3).
 */
export async function transition(
  actor: Actor,
  claim: ClaimDoc,
  action: ClaimAction,
  options: { set?: Record<string, unknown>; comment?: string } = {},
) {
  const to = nextStatus(claim.status, action, actor.role);
  if (!to) throw claimChanged();
  const updated = await Claim.findOneAndUpdate(
    { _id: claim._id, status: claim.status, version: claim.version },
    { $set: { status: to, ...options.set }, $inc: { version: 1 } },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!updated) throw claimChanged();
  await ClaimEvent.create({
    claimId: claim._id,
    actorId: actor.id,
    actorRole: actor.role,
    action: EVENT_FOR[action],
    fromStatus: claim.status,
    toStatus: to,
    comment: options.comment || undefined,
    visibleToPolicyholder: true,
  });
  return updated;
}

// ---------- Policyholder operations ----------

export async function listPolicies(actor: Actor) {
  const policies = await Policy.find({ ownerId: actor.id }).sort({ policyNumber: 1 }).lean();
  return policies.map(toPolicyDto);
}

export async function listClaims(actor: Actor) {
  const claims = await Claim.find({ policyholderId: actor.id }).sort({ updatedAt: -1 }).lean();
  return claims.map(toClaimSummaryDto);
}

export async function getClaim(actor: Actor, id: string) {
  const { claim, policy } = await loadClaim(actor, id);
  return dto(actor, claim, policy);
}

/** BR1: a Draft on one of my Active policies, with a matching claim type. */
export async function createDraft(actor: Actor, input: CreateClaimInput) {
  const policy = await Policy.findOne({ _id: input.policyId, ownerId: actor.id }).lean();
  if (!policy) throw policyNotFound();
  if (policy.status !== PolicyStatus.Active) {
    throw ruleBroken("POLICY_NOT_ACTIVE", "This policy is not active", [
      { path: "policyId", message: "This policy is not active" },
    ]);
  }
  if (!claimTypesFor(policy.type).includes(input.claimType)) {
    throw ruleBroken("CLAIM_TYPE_NOT_ALLOWED", "This claim type doesn't match the policy.", [
      { path: "claimType", message: "This claim type doesn't match the policy." },
    ]);
  }
  const claim = await Claim.create({
    policyId: policy._id,
    policyholderId: actor.id,
    claimType: input.claimType,
    status: ClaimStatus.Draft,
  });
  await ClaimEvent.create({
    claimId: claim._id,
    actorId: actor.id,
    actorRole: actor.role,
    action: ClaimEventAction.Created,
    toStatus: ClaimStatus.Draft,
    visibleToPolicyholder: true,
  });
  // Read back as a plain record, the same shape every other operation returns.
  return dto(actor, (await Claim.findById(claim._id).lean())!, policy);
}

/** BR5: only Drafts can be edited. Returns notices (late, duplicate) that warn but don't block. */
export async function updateDraft(
  actor: Actor,
  id: string,
  input: UpdateClaimInput,
  now = new Date(),
) {
  const { claim, policy } = await loadClaim(actor, id);
  if (claim.status !== ClaimStatus.Draft) throw claimChanged();

  const set: Record<string, unknown> = {};
  const unset: Record<string, ""> = {};
  const problems: FieldError[] = [];

  for (const [field, value] of Object.entries(input.incident ?? {})) {
    if (value === null || value === "") unset[`incident.${field}`] = "";
    else if (field === "date") {
      const problem = incidentDateProblem(value as string, policy, todayInSouthAfrica(now));
      if (problem) problems.push(problem);
      set["incident.date"] = new Date(value as string);
    } else set[`incident.${field}`] = value;
  }
  if (input.claimedAmountCents !== undefined) {
    const amountProblem = claimedAmountProblem(
      input.claimedAmountCents,
      policy,
      confirmedTotal(await documentsOf(claim._id)),
    );
    if (amountProblem) problems.push(amountProblem);
    set.claimedAmountCents = input.claimedAmountCents;
  }
  if (problems.length > 0)
    throw ruleBroken("INVALID_CLAIM_DETAILS", problems[0]!.message, problems);

  const updated = await Claim.findOneAndUpdate(
    { _id: claim._id, status: ClaimStatus.Draft, version: claim.version },
    { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}), $inc: { version: 1 } },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!updated) throw claimChanged();

  const notices: Array<{ code: string; message: string }> = [];
  if (updated.incident?.date) {
    const date = toDateString(updated.incident.date);
    if (isLateNotification(date, todayInSouthAfrica(now))) {
      notices.push({ code: "LATE_NOTIFICATION", message: MESSAGES.late });
    }
    const duplicate = await possibleDuplicateOf(updated, date);
    if (duplicate)
      notices.push({ code: "POSSIBLE_DUPLICATE", message: MESSAGES.duplicate(duplicate) });
  }
  return { claim: await dto(actor, updated, policy), notices };
}

export async function deleteDraft(actor: Actor, id: string, storage: StorageService) {
  const { claim } = await loadClaim(actor, id);
  if (claim.status !== ClaimStatus.Draft) throw claimChanged();
  const { deletedCount } = await Claim.deleteOne({
    _id: claim._id,
    status: ClaimStatus.Draft,
    version: claim.version,
  });
  if (deletedCount !== 1) throw claimChanged();
  // The Draft's documents go with it: the stored files, then their records (T-DOC-4).
  // The "Created" event stays: the audit trail is never deleted (BR12).
  const documents = await ClaimDocument.find({ claimId: claim._id }, { blobName: 1 }).lean();
  await Promise.allSettled(documents.map((d) => storage.delete(d.blobName)));
  await ClaimDocument.deleteMany({ claimId: claim._id });
}

/** US9: checks everything, gives the claim number (BR3) and sets the flags the assessor sees. */
export async function submitClaim(actor: Actor, id: string, now = new Date()) {
  const { claim, policy } = await loadClaim(actor, id);
  if (!nextStatus(claim.status, "submit", actor.role)) throw claimChanged();
  const today = todayInSouthAfrica(now);
  const documents = await documentsOf(claim._id);

  // BR9 first: a person must have confirmed or corrected every AI-suggested detail.
  // (Checked before the amount, because the amount comes from the confirmed totals.)
  const readable = documents.filter((d) => isReadableDocType(d.docType));
  const unconfirmed = readable.some(
    (d) =>
      effectiveStatus(d.extraction, now) === ExtractionStatus.Pending ||
      !allConfirmed(d.extraction),
  );
  if (unconfirmed) {
    throw ruleBroken("UNCONFIRMED_FIELDS", MESSAGES.unconfirmed, [
      { path: "documents", message: MESSAGES.unconfirmed },
    ]);
  }

  const problems: FieldError[] = [];
  const incident = claim.incident ?? {};
  const date = incident.date ? toDateString(incident.date) : null;
  if (!date) problems.push({ path: "incident.date", message: MESSAGES.required });
  else {
    const problem = incidentDateProblem(date, policy, today);
    if (problem) problems.push(problem);
  }
  if (!incident.place) problems.push({ path: "incident.place", message: MESSAGES.required });
  if (!incident.description)
    problems.push({ path: "incident.description", message: MESSAGES.required });
  if (claim.claimType === "MotorTheft" && !incident.sapsCaseNumber) {
    problems.push({ path: "incident.sapsCaseNumber", message: MESSAGES.required });
  }
  if (claim.claimedAmountCents <= 0)
    problems.push({ path: "claimedAmountCents", message: MESSAGES.required });
  else {
    const amountProblem = claimedAmountProblem(
      claim.claimedAmountCents,
      policy,
      confirmedTotal(documents),
    );
    if (amountProblem) problems.push(amountProblem);
  }
  if (problems.length > 0) {
    throw ruleBroken("INCOMPLETE_CLAIM", "Some details are missing or not valid.", problems);
  }

  const missing = missingDocuments(
    claim.claimType,
    documents.map((d) => d.docType),
  );
  if (missing.length > 0) {
    const message = MESSAGES.missingDocuments(missing);
    throw ruleBroken("MISSING_DOCUMENTS", message, [{ path: "documents", message }]);
  }

  const flags: ClaimFlag[] = [];
  if (isLateNotification(date!, today)) flags.push(ClaimFlag.LateNotification);
  if (await possibleDuplicateOf(claim, date!)) flags.push(ClaimFlag.PossibleDuplicate);
  // BR10: tell the assessor where the AI was unsure, or the person changed its answer.
  if (readable.some((d) => hasLowConfidence(d.extraction))) flags.push(ClaimFlag.LowConfidence);
  if (readable.some((d) => hasChanges(d.extraction))) flags.push(ClaimFlag.ChangedByPolicyholder);

  // A number used by a submit that then loses a race is skipped, never reused (BR3).
  const claimNumber = await nextClaimNumber(Number(today.slice(0, 4)));
  const updated = await transition(actor, claim, "submit", {
    set: { claimNumber, submittedAt: now, flags },
  });
  return dto(actor, updated, policy);
}

export async function withdrawClaim(actor: Actor, id: string, comment?: string) {
  const { claim, policy } = await loadClaim(actor, id);
  const updated = await transition(actor, claim, "withdraw", { comment });
  return dto(actor, updated, policy);
}

/** US11: a reply needs a comment, or a document added since the assessor asked. */
export async function replyToMoreInfo(actor: Actor, id: string, comment?: string) {
  const { claim, policy } = await loadClaim(actor, id);
  if (!nextStatus(claim.status, "reply", actor.role)) throw claimChanged();
  if (!comment) {
    const askedAt = claim.decision?.decidedAt ?? claim.updatedAt;
    const newDocuments = await ClaimDocument.countDocuments({
      claimId: claim._id,
      uploadedAt: { $gt: askedAt },
    });
    if (newDocuments === 0) throw ruleBroken("EMPTY_REPLY", MESSAGES.emptyReply);
  }
  const updated = await transition(actor, claim, "reply", { comment });
  return dto(actor, updated, policy);
}

/** BR12: the audit trail, oldest first. Policyholders only see events meant for them. */
export async function listEvents(actor: Actor, id: string) {
  const { claim } = await loadClaim(actor, id);
  const filter =
    actor.role === Role.Policyholder
      ? { claimId: claim._id, visibleToPolicyholder: true }
      : { claimId: claim._id };
  const events = await ClaimEvent.find(filter)
    .sort({ createdAt: 1 })
    .populate<{ actorId: { fullName: string } | null }>("actorId", "fullName")
    .lean();
  return events.map((e) => ({
    id: e._id.toString(),
    action: e.action,
    fromStatus: e.fromStatus ?? null,
    toStatus: e.toStatus ?? null,
    comment: e.comment ?? null,
    actor: { name: e.actorId?.fullName ?? "Unknown", role: e.actorRole },
    createdAt: e.createdAt,
  }));
}
