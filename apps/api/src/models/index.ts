import { Claim } from "./Claim";
import { ClaimDocument } from "./ClaimDocument";
import { ClaimEvent } from "./ClaimEvent";
import { Counter } from "./Counter";
import { Policy } from "./Policy";
import { User } from "./User";

export { Claim, ClaimDocument, ClaimEvent, Counter, Policy, User };
export { nextClaimNumber, setClaimNumberCounter } from "./Counter";

export const ALL_MODELS = [User, Policy, Claim, ClaimDocument, ClaimEvent, Counter];

/**
 * Creates every index from plan 8.3. Called by the seed script before any data
 * is loaded, because Cosmos DB can only add a unique index to an empty collection.
 */
export async function ensureIndexes(): Promise<void> {
  for (const model of ALL_MODELS) {
    await model.createCollection();
    await model.createIndexes();
  }
}

export type { ClaimRecord } from "./Claim";
export type { ClaimDocumentRecord } from "./ClaimDocument";
export type { ClaimEventRecord } from "./ClaimEvent";
export type { PolicyRecord } from "./Policy";
export type { UserRecord } from "./User";
