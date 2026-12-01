import { ClaimEventAction, ClaimStatus, MAX_TEXT_LENGTH, Role } from "@claimsmart/shared";
import { model, Schema, Types, type InferSchemaType } from "mongoose";
import { values } from "./validators";

// PRD BR12: the audit trail. One event per change to a claim. Events can be
// added but never changed or deleted through the app (plan P8, test T-DB-7).

const eventSchema = new Schema(
  {
    claimId: { type: Types.ObjectId, ref: "Claim", required: true },
    actorId: { type: Types.ObjectId, ref: "User", required: true },
    actorRole: { type: String, required: true, enum: values(Role) },
    action: { type: String, required: true, enum: values(ClaimEventAction) },
    fromStatus: { type: String, enum: values(ClaimStatus) },
    toStatus: { type: String, enum: values(ClaimStatus) },
    comment: { type: String, trim: true, maxlength: MAX_TEXT_LENGTH },
    // Assessor-only notes (e.g. take-overs) are hidden from the policyholder.
    visibleToPolicyholder: { type: Boolean, required: true, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

const IMMUTABLE = "Claim events cannot be changed or deleted.";
const refuse = () => {
  throw new Error(IMMUTABLE);
};

eventSchema.pre(
  [
    "updateOne",
    "updateMany",
    "findOneAndUpdate",
    "replaceOne",
    "findOneAndReplace",
    "deleteOne",
    "deleteMany",
    "findOneAndDelete",
  ],
  { document: false, query: true },
  refuse,
);
eventSchema.pre(["deleteOne", "updateOne"], { document: true, query: false }, refuse);
eventSchema.pre("save", function () {
  if (!this.isNew) refuse();
});

eventSchema.index({ claimId: 1, createdAt: 1 });

export type ClaimEventRecord = InferSchemaType<typeof eventSchema>;
export const ClaimEvent = model("ClaimEvent", eventSchema, "claimevents");
