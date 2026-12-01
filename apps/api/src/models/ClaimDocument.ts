import {
  ALLOWED_MIME_TYPES,
  DocType,
  ExtractionFieldName,
  ExtractionStatus,
  MAX_FILE_SIZE_BYTES,
} from "@claimsmart/shared";
import { model, Schema, Types, type InferSchemaType } from "mongoose";
import { values } from "./validators";

// PRD 10.1 documents. The file itself lives in Blob Storage (B5); this is its record.

// BR9: one AI-suggested field. suggestedValue comes from the AI and is never
// overwritten; confirmedValue is what the policyholder accepted or typed.
// Amounts are cents, dates are "YYYY-MM-DD", text is text.
const extractionFieldSchema = new Schema(
  {
    name: { type: String, required: true, enum: values(ExtractionFieldName) },
    suggestedValue: { type: Schema.Types.Mixed },
    confidence: { type: Number, min: 0, max: 1 },
    confirmedValue: { type: Schema.Types.Mixed },
    confirmedAt: { type: Date },
    changedByPolicyholder: { type: Boolean, default: false },
  },
  { _id: false },
);

const extractionSchema = new Schema(
  {
    status: { type: String, required: true, enum: values(ExtractionStatus) },
    fields: { type: [extractionFieldSchema], default: [] },
    modelId: { type: String },
    startedAt: { type: Date },
    analysedAt: { type: Date },
  },
  { _id: false },
);

const documentSchema = new Schema(
  {
    claimId: { type: Types.ObjectId, ref: "Claim", required: true },
    docType: { type: String, required: true, enum: values(DocType) },
    // BR8: a random name in the private container, never the user's file name.
    blobName: { type: String, required: true },
    originalFileName: { type: String, required: true, trim: true, maxlength: 255 },
    mimeType: { type: String, required: true, enum: [...ALLOWED_MIME_TYPES] },
    sizeBytes: { type: Number, required: true, min: 1, max: MAX_FILE_SIZE_BYTES },
    sha256: { type: String, required: true, match: [/^[0-9a-f]{64}$/, "must be a SHA-256 hash"] },
    uploadedBy: { type: Types.ObjectId, ref: "User", required: true },
    uploadedAt: { type: Date, required: true, default: () => new Date() },
    extraction: { type: extractionSchema },
  },
  { versionKey: false },
);

documentSchema.index({ claimId: 1 });

export type ClaimDocumentRecord = InferSchemaType<typeof documentSchema>;
export const ClaimDocument = model("ClaimDocument", documentSchema, "documents");
