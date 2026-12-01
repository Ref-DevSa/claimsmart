import { z } from "zod";
import { ClaimType } from "../enums";
import { freeText } from "../text";

// Request bodies for the policyholder claim routes (plan 10.1). Strict objects:
// any field not listed here (status, flags, claimNumber...) is refused (P11).
// The web forms use the same schemas later, so both sides check the same rules.

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a date like 2026-11-18.");
const objectId = z.string().regex(/^[0-9a-f]{24}$/, "Must be a valid id.");
const cents = z.number().int("Must be whole cents.").min(0);

export const createClaimSchema = z.strictObject({
  policyId: objectId,
  claimType: z.enum(Object.values(ClaimType) as [ClaimType, ...ClaimType[]]),
});

export const updateClaimSchema = z.strictObject({
  incident: z
    .strictObject({
      date: isoDate.optional(),
      time: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Must be a time like 07:40.")
        .nullable()
        .optional(),
      place: z.string().trim().max(120).optional(),
      description: freeText().optional(),
      sapsCaseNumber: z.string().trim().max(40).nullable().optional(),
    })
    .optional(),
  claimedAmountCents: cents.optional(),
});

export const submitClaimSchema = z.strictObject({
  // US9: "I confirm the information I've given is true and complete."
  declarationAccepted: z.literal(true, { error: "Please confirm the declaration." }),
});

export const withdrawClaimSchema = z.strictObject({ comment: freeText().optional() });

export const replySchema = z.strictObject({ comment: freeText().optional() });

export type CreateClaimInput = z.infer<typeof createClaimSchema>;
export type UpdateClaimInput = z.infer<typeof updateClaimSchema>;
