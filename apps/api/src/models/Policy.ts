import { HouseholdCover, PolicyStatus, PolicyType } from "@claimsmart/shared";
import { model, Schema, Types, type InferSchemaType } from "mongoose";
import { positiveCents, values } from "./validators";

// PRD 10.1 policies. Fictional only; created by the seed script (no admin screens in v1).

/** Motor: { make, model, year, registration }. Household: { address, cover }. */
function insuredItemMatchesType(this: { type?: string }, item: Record<string, unknown>) {
  if (!item || typeof item !== "object") return false;
  if (this.type === PolicyType.Motor) {
    return (
      typeof item.make === "string" &&
      typeof item.model === "string" &&
      Number.isInteger(item.year) &&
      typeof item.registration === "string"
    );
  }
  if (this.type === PolicyType.Household) {
    return (
      typeof item.address === "string" && (values(HouseholdCover) as unknown[]).includes(item.cover)
    );
  }
  return false;
}

function glassExcessIsValid(this: { type?: string; excessCents?: number }, value: number) {
  if (this.type !== PolicyType.Motor) return false; // only reached when a value is set
  if (!Number.isInteger(value) || value < 0) return false;
  const excess = this.excessCents;
  return !(Number.isInteger(excess) && (excess as number) > 0 && value > (excess as number));
}

const policySchema = new Schema(
  {
    policyNumber: { type: String, required: true, trim: true },
    ownerId: { type: Types.ObjectId, ref: "User", required: true },
    type: { type: String, required: true, enum: values(PolicyType) },
    status: { type: String, required: true, enum: values(PolicyStatus) },
    coverStart: { type: Date, required: true },
    coverEnd: {
      type: Date,
      required: true,
      validate: {
        validator(this: { coverStart?: Date }, end: Date) {
          return !this.coverStart || end > this.coverStart;
        },
        message: "must be after the cover start date",
      },
    },
    sumInsuredCents: { type: Number, required: true, validate: positiveCents },
    excessCents: { type: Number, required: true, validate: positiveCents },
    // PRD v0.3: a separate, lower excess for windscreen claims. Motor policies only.
    glassExcessCents: {
      type: Number,
      required: [
        function (this: { type?: string }) {
          return this.type === PolicyType.Motor;
        },
        "is required for motor policies",
      ],
      validate: {
        validator: glassExcessIsValid,
        message: "must be whole cents, not more than the excess, and motor only",
      },
    },
    insuredItem: {
      type: Schema.Types.Mixed,
      required: true,
      validate: { validator: insuredItemMatchesType, message: "does not match the policy type" },
    },
  },
  { timestamps: true, versionKey: false },
);

policySchema.index({ ownerId: 1 });
policySchema.index({ policyNumber: 1 }, { unique: true });

export type PolicyRecord = InferSchemaType<typeof policySchema>;
export const Policy = model("Policy", policySchema, "policies");
