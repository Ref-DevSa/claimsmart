import {
  amountPayable,
  applicableExcess,
  ClaimEventAction,
  ClaimStatus,
  daysBetween,
  formatRand,
  QUEUE_PAGE_SIZE,
  todayInSouthAfrica,
  type ClaimAction,
  type DecisionInput,
  type QueueQuery,
} from "@claimsmart/shared";
import { HttpError } from "../../middleware/errorHandler";
import { Claim, ClaimEvent } from "../../models";
import { dto, loadClaim, transition, type Actor } from "./claimService";
import { claimChanged, ruleBroken } from "./errors";

// Assessor work (PRD F8, F9, US13 to US16): the queue, starting and taking over
// reviews, and decisions. Every change goes through the same status table and
// version check as the policyholder's, and writes a Claim event (BR12).

const reviewTaken = () =>
  new HttpError(409, "REVIEW_TAKEN", "Another assessor has just started this review.");

const SORTS: Record<QueueQuery["sort"], Record<string, 1 | -1>> = {
  oldest: { submittedAt: 1 },
  newest: { submittedAt: -1 },
  amountHigh: { claimedAmountCents: -1 },
  amountLow: { claimedAmountCents: 1 },
};

/** Search text is matched literally: ".*" finds ".*", not everything. */
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** US13: the claims queue. Drafts are never shown; 20 per page. */
export async function listQueue(actor: Actor, query: QueueQuery, now = new Date()) {
  const filter: Record<string, unknown> = {
    status: query.status.length > 0 ? { $in: query.status } : { $ne: ClaimStatus.Draft },
  };
  if (query.claimType) filter.claimType = query.claimType;
  if (query.assigned === "me") filter.assignedAssessorId = actor.id;
  if (query.q) filter.claimNumber = { $regex: literal(query.q), $options: "i" };

  const [total, claims] = await Promise.all([
    Claim.countDocuments(filter),
    Claim.find(filter)
      .sort(SORTS[query.sort])
      .skip((query.page - 1) * QUEUE_PAGE_SIZE)
      .limit(QUEUE_PAGE_SIZE)
      .populate<{ policyholderId: { _id: unknown; fullName: string } }>(
        "policyholderId",
        "fullName",
      )
      .populate<{ assignedAssessorId: { _id: { toString(): string }; fullName: string } | null }>(
        "assignedAssessorId",
        "fullName",
      )
      .lean(),
  ]);

  const today = todayInSouthAfrica(now);
  return {
    page: query.page,
    pageSize: QUEUE_PAGE_SIZE,
    total,
    items: claims.map((c) => ({
      id: c._id.toString(),
      claimNumber: c.claimNumber ?? null,
      policyholderName: c.policyholderId?.fullName ?? "Unknown",
      claimType: c.claimType,
      incidentDate: c.incident?.date ? c.incident.date.toISOString().slice(0, 10) : null,
      claimedAmountCents: c.claimedAmountCents,
      flags: c.flags,
      status: c.status,
      assignedAssessor: c.assignedAssessorId
        ? { id: c.assignedAssessorId._id.toString(), name: c.assignedAssessorId.fullName }
        : null,
      submittedAt: c.submittedAt ?? null,
      daysSinceSubmitted: c.submittedAt
        ? daysBetween(todayInSouthAfrica(c.submittedAt), today)
        : null,
    })),
  };
}

/** Midnight on Monday of this week, South African time. */
function startOfWeekInSouthAfrica(now: Date): Date {
  const today = todayInSouthAfrica(now);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const monday = new Date(`${today}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((weekday + 6) % 7));
  return new Date(`${monday.toISOString().slice(0, 10)}T00:00:00+02:00`);
}

/** The four tiles on S7. */
export async function queueSummary(now = new Date()) {
  const [submitted, inReview, moreInfoNeeded, decidedThisWeek] = await Promise.all([
    Claim.countDocuments({ status: ClaimStatus.Submitted }),
    Claim.countDocuments({ status: ClaimStatus.InReview }),
    Claim.countDocuments({ status: ClaimStatus.MoreInfoNeeded }),
    Claim.countDocuments({
      status: { $in: [ClaimStatus.Approved, ClaimStatus.Rejected] },
      "decision.decidedAt": { $gte: startOfWeekInSouthAfrica(now) },
    }),
  ]);
  return { submitted, inReview, moreInfoNeeded, decidedThisWeek };
}

const isMine = (claim: { assignedAssessorId?: { toString(): string } | null }, actor: Actor) =>
  claim.assignedAssessorId?.toString() === actor.id;

/**
 * BR20: Submitted → In review, assigned to me. A review another assessor holds
 * can only be taken over on purpose (takeOver: true), and that is recorded.
 */
export async function startReview(actor: Actor, id: string, takeOver = false) {
  const { claim, policy } = await loadClaim(actor, id);

  if (claim.status === ClaimStatus.Submitted) {
    try {
      const updated = await transition(actor, claim, "startReview", {
        set: { assignedAssessorId: actor.id },
      });
      return dto(actor, updated, policy);
    } catch (error) {
      // E2: someone else got there first. Say who has it, not just "changed".
      const now = await Claim.findById(claim._id).lean();
      if (now?.status === ClaimStatus.InReview && now.assignedAssessorId && !isMine(now, actor)) {
        throw reviewTaken();
      }
      throw error;
    }
  }

  const reviewing = [ClaimStatus.InReview, ClaimStatus.MoreInfoNeeded] as string[];
  if (!reviewing.includes(claim.status)) throw claimChanged();
  if (isMine(claim, actor)) return dto(actor, claim, policy);
  if (!takeOver) throw reviewTaken();

  const updated = await Claim.findOneAndUpdate(
    { _id: claim._id, status: claim.status, version: claim.version },
    { $set: { assignedAssessorId: actor.id }, $inc: { version: 1 } },
    { returnDocument: "after" },
  ).lean();
  if (!updated) throw claimChanged();
  await ClaimEvent.create({
    claimId: claim._id,
    actorId: actor.id,
    actorRole: actor.role,
    action: ClaimEventAction.ReviewTakenOver,
    fromStatus: claim.status,
    toStatus: claim.status,
    // An internal hand-over between staff: the policyholder doesn't need to see it.
    visibleToPolicyholder: false,
  });
  return dto(actor, updated, policy);
}

const ACTION_FOR: Record<DecisionInput["outcome"], ClaimAction> = {
  Approve: "approve",
  Reject: "reject",
  RequestMoreInfo: "requestMoreInfo",
};

/** BR6, BR7: a decision by the assessor reviewing the claim. Approve and Reject are final. */
export async function decide(actor: Actor, id: string, input: DecisionInput, now = new Date()) {
  const { claim, policy } = await loadClaim(actor, id);
  if (claim.status !== ClaimStatus.InReview) throw claimChanged();
  if (!isMine(claim, actor)) throw reviewTaken();

  const decision: Record<string, unknown> = {
    outcome: input.outcome,
    comment: input.comment,
    decidedBy: actor.id,
    decidedAt: now,
  };
  if (input.outcome === "Reject") decision.reason = input.reason;
  if (input.outcome === "Approve") {
    if (input.approvedAmountCents > policy.sumInsuredCents) {
      const message = `The approved amount can't be more than the sum insured of ${formatRand(policy.sumInsuredCents)}.`;
      throw ruleBroken("INVALID_DECISION", message, [{ path: "approvedAmountCents", message }]);
    }
    decision.approvedAmountCents = input.approvedAmountCents;
    decision.amountPayableCents = amountPayable(
      input.approvedAmountCents,
      applicableExcess(policy, claim.claimType),
    );
  }

  const updated = await transition(actor, claim, ACTION_FOR[input.outcome], {
    set: { decision },
    comment: input.comment,
  });
  return dto(actor, updated, policy);
}
