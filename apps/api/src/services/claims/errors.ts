import { HttpError, type FieldError } from "../../middleware/errorHandler";

// Errors the claim routes can answer with. Messages people see use PRD wording.

/** BR13: other people's claims (and Drafts, for assessors) are "not found", never "forbidden". */
export const claimNotFound = () =>
  new HttpError(404, "CLAIM_NOT_FOUND", "We couldn't find that claim.");

export const policyNotFound = () =>
  new HttpError(404, "POLICY_NOT_FOUND", "We couldn't find that policy.");

/** E2, E3, BR4: the claim isn't in a status that allows this, or someone changed it first. */
export const claimChanged = () =>
  new HttpError(409, "CLAIM_CHANGED", "This claim has changed. Please refresh.");

/** A business rule says no. `fields` points the screen at the right input. */
export const ruleBroken = (code: string, message: string, fields?: FieldError[]) =>
  new HttpError(422, code, message, fields);
