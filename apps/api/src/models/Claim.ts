import {
  CLAIM_NUMBER_PATTERN,
  ClaimFlag,
  ClaimStatus,
  ClaimType,
  DecisionOutcome,
  MAX_TEXT_LENGTH,
  MIN_DECISION_COMMENT_LENGTH,
  RejectReason,
} from "@claimsmart/shared";
import { model, Schema, Types, type InferSchemaType } from "mongoose";
import { positiveCents, values, wholeCents } from "./validators";

// PRD 10.1 claims. The model checks the shape of the data. The business rules
// (cover period, required documents, who may change what) live in the claim
// service (B4), because they need other records and the signed-in user.

const incidentSchema = new Schema(
  {
    date: { type: Date },
    time: { type: String, match: [/^([01]\d|2[0-3]):[0-5]\d$/, "must be HH:MM"] },
    place: { type: String, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: MAX_TEXT_LENGTH },
    sapsCaseNumber: { type: String, trim: true, maxlength: 40 },
  },
  { _id: false },
);

const decisionSchema = new Schema(
  {
    outcome: { type: String, required: true, enum: values(DecisionOutcome) },
    reason: { type: String, enum: values(RejectReason) },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: MIN_DECISION_COMMENT_LENGTH,
      maxlength: MAX_TEXT_LENGTH,
    },
    approvedAmountCents: { type: Number, validate: positiveCents },
    amountPayableCents: { type: Number, validate: wholeCents },
    decidedBy: { type: Types.ObjectId, ref: "User", required: true },
    decidedAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false },
);

const claimSchema = new Schema(
  {
    // BR3: given only on submission. Drafts have no claim number at all.
    claimNumber: {
      type: String,
      match: [CLAIM_NUMBER_PATTERN, "must look like CS-2026-000123"],
    },
    policyId: { type: Types.ObjectId, ref: "Policy", required: true },
    policyholderId: { type: Types.ObjectId, ref: "User", required: true },
    claimType: { type: String, required: true, enum: values(ClaimType) },
    status: {
      type: String,
      required: true,
      enum: values(ClaimStatus),
      default: ClaimStatus.Draft,
    },
    incident: { type: incidentSchema, default: () => ({}) },
    claimedAmountCents: { type: Number, default: 0, validate: wholeCents },
    flags: { type: [{ type: String, enum: values(ClaimFlag) }], default: [] },
    assignedAssessorId: { type: Types.ObjectId, ref: "User" },
    // The final Approve/Reject (or the latest Request more info). Full history is in claimEvents.
    decision: { type: decisionSchema },
    submittedAt: { type: Date },
    // Optimistic concurrency (plan 8.4): every change says which version it expects.
    version: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

claimSchema.index({ policyholderId: 1, updatedAt: -1 });
claimSchema.index({ status: 1, submittedAt: 1 });
// Sparse: Drafts (no claimNumber) are left out, so they never clash with each other.
// To check against Cosmos DB in B11 (T-AZ-3).
claimSchema.index({ claimNumber: 1 }, { unique: true, sparse: true });
claimSchema.index({ policyId: 1, "incident.date": 1 });
// Queue sorting (B7). Cosmos DB needs an index on every field used to sort.
claimSchema.index({ submittedAt: 1 });
claimSchema.index({ claimedAmountCents: -1 });

export type ClaimRecord = InferSchemaType<typeof claimSchema>;
export const Claim = model("Claim", claimSchema, "claims");
