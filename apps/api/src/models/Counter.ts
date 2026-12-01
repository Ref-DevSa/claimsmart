import { model, Schema } from "mongoose";
import { withCosmosRetry } from "../db/connection";

// BR3: one counter document per year, e.g. { _id: "claimNumber-2026", seq: 124 }.
// $inc is atomic in the database, so two claims submitted at the same moment
// can never get the same number.
const counterSchema = new Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { versionKey: false },
);

export const Counter = model("Counter", counterSchema, "counters");

const counterId = (year: number) => `claimNumber-${year}`;
const DUPLICATE_KEY = 11000;

export async function nextClaimNumber(year: number): Promise<string> {
  // The very first claims of a year race to create the counter document; the
  // losers get a duplicate-key error and simply try again (the document now exists).
  for (let attempt = 0; ; attempt++) {
    try {
      const counter = await withCosmosRetry(() =>
        Counter.findOneAndUpdate(
          { _id: counterId(year) },
          { $inc: { seq: 1 } },
          { upsert: true, returnDocument: "after" },
        ).lean(),
      );
      return `CS-${year}-${String(counter!.seq).padStart(6, "0")}`;
    } catch (error) {
      if ((error as { code?: number }).code !== DUPLICATE_KEY || attempt >= 5) throw error;
    }
  }
}

/** Used by the seed script so new claims continue after the seeded claim numbers. */
export async function setClaimNumberCounter(year: number, seq: number): Promise<void> {
  await Counter.updateOne({ _id: counterId(year) }, { $set: { seq } }, { upsert: true });
}
