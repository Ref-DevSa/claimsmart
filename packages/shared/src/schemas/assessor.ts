import { z } from "zod";
import { ClaimStatus, ClaimType, RejectReason } from "../enums";
import { MIN_DECISION_COMMENT_LENGTH } from "../constants";
import { freeText } from "../text";

// Assessor requests (plan 10.1, PRD US13 to US16). Shared with the web app so the
// queue filters and the decision form (M4) check the same rules as the API.

/** Statuses an assessor can filter on: everything except Draft. */
export const QUEUE_STATUSES = Object.values(ClaimStatus).filter((s) => s !== ClaimStatus.Draft);
export const QUEUE_SORTS = ["oldest", "newest", "amountHigh", "amountLow"] as const;
export const QUEUE_PAGE_SIZE = 20;

export const queueQuerySchema = z.strictObject({
  // "Submitted,InReview" in the web address, so filters can be bookmarked (T-NAV-6).
  status: z
    .string()
    .optional()
    .transform((s) =>
      s
        ? s
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean)
        : [],
    )
    .pipe(z.array(z.enum(QUEUE_STATUSES as [ClaimStatus, ...ClaimStatus[]]))),
  claimType: z.enum(Object.values(ClaimType) as [ClaimType, ...ClaimType[]]).optional(),
  assigned: z.literal("me").optional(),
  q: z.string().trim().max(20).optional(),
  sort: z.enum(QUEUE_SORTS).default("oldest"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

export const startReviewSchema = z.strictObject({
  // BR20: set to true to take over a review another assessor started.
  takeOver: z.boolean().optional(),
});

// BR6: at least 10 characters, in the PRD wording (M4 design); BR19's 2 000 limit too.
const TOO_SHORT = "Please write at least 10 characters.";
const comment = z
  .string({ error: TOO_SHORT })
  .pipe(freeText())
  .refine((s) => s.length >= MIN_DECISION_COMMENT_LENGTH, TOO_SHORT);

export const decisionSchema = z.discriminatedUnion("outcome", [
  z.strictObject({
    outcome: z.literal("Approve"),
    approvedAmountCents: z.number().int("Must be whole cents.").positive(),
    comment,
  }),
  z.strictObject({
    outcome: z.literal("Reject"),
    reason: z.enum(Object.values(RejectReason) as [RejectReason, ...RejectReason[]], {
      error: "Please choose a reason.",
    }),
    comment,
  }),
  z.strictObject({ outcome: z.literal("RequestMoreInfo"), comment }),
]);

export type QueueQuery = z.infer<typeof queueQuerySchema>;
export type DecisionInput = z.infer<typeof decisionSchema>;
