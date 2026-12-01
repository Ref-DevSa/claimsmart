import { Role } from "@claimsmart/shared";
import { model, Schema, type InferSchemaType } from "mongoose";
import { values } from "./validators";

// PRD 10.1 users. Created from the sign-in token on first use (B3).
const userSchema = new Schema(
  {
    // The `oid` claim in the Entra token; "mock-..." ids are used before B11.
    entraObjectId: { type: String, required: true, trim: true },
    // BR14: exactly one role per account.
    role: { type: String, required: true, enum: values(Role) },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "must be a valid email address"],
    },
    lastSignInAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);

userSchema.index({ entraObjectId: 1 }, { unique: true });

export type UserRecord = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema, "users");
