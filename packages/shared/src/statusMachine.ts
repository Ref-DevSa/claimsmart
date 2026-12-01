import { ClaimStatus, Role } from "./enums";

// PRD 4.3: the claim life cycle. This table is the ONLY place that decides which
// status changes are allowed and who may make them (BR4). The API and the
// screens both use it, so a button is only shown when the API would accept it.

export type ClaimAction =
  "submit" | "startReview" | "withdraw" | "requestMoreInfo" | "approve" | "reject" | "reply";

interface Transition {
  from: ClaimStatus;
  action: ClaimAction;
  role: Role;
  to: ClaimStatus;
}

const { Draft, Submitted, InReview, MoreInfoNeeded, Approved, Rejected, Withdrawn } = ClaimStatus;
const { Policyholder, Assessor } = Role;

export const TRANSITIONS: readonly Transition[] = Object.freeze([
  { from: Draft, action: "submit", role: Policyholder, to: Submitted },
  { from: Submitted, action: "startReview", role: Assessor, to: InReview },
  { from: Submitted, action: "withdraw", role: Policyholder, to: Withdrawn },
  { from: InReview, action: "requestMoreInfo", role: Assessor, to: MoreInfoNeeded },
  { from: InReview, action: "approve", role: Assessor, to: Approved },
  { from: InReview, action: "reject", role: Assessor, to: Rejected },
  { from: MoreInfoNeeded, action: "reply", role: Policyholder, to: InReview },
  { from: MoreInfoNeeded, action: "withdraw", role: Policyholder, to: Withdrawn },
]);

/** The status after `action`, or null if the action isn't allowed now for this role. */
export function nextStatus(from: ClaimStatus, action: ClaimAction, role: Role): ClaimStatus | null {
  return (
    TRANSITIONS.find((t) => t.from === from && t.action === action && t.role === role)?.to ?? null
  );
}

/** True if this role may move a claim from one status to the other. */
export function canTransition(from: ClaimStatus, to: ClaimStatus, role: Role): boolean {
  return TRANSITIONS.some((t) => t.from === from && t.to === to && t.role === role);
}
