import { describe, expect, it } from "vitest";
import { ClaimStatus, Role } from "../src/enums";
import { canTransition, nextStatus, type ClaimAction } from "../src/statusMachine";

const { Draft, Submitted, InReview, MoreInfoNeeded, Approved, Rejected, Withdrawn } = ClaimStatus;
const { Policyholder: PH, Assessor: A } = Role;

// PRD 4.3: the ONLY allowed changes, who makes them, and with which action.
const ALLOWED: Array<[ClaimStatus, ClaimAction, Role, ClaimStatus]> = [
  [Draft, "submit", PH, Submitted],
  [Submitted, "startReview", A, InReview],
  [Submitted, "withdraw", PH, Withdrawn],
  [InReview, "requestMoreInfo", A, MoreInfoNeeded],
  [InReview, "approve", A, Approved],
  [InReview, "reject", A, Rejected],
  [MoreInfoNeeded, "reply", PH, InReview],
  [MoreInfoNeeded, "withdraw", PH, Withdrawn],
];

describe("T-SH-1 status machine (PRD 4.3, BR4)", () => {
  it.each(ALLOWED)("%s --%s by %s--> %s is allowed", (from, action, role, to) => {
    expect(nextStatus(from, action, role)).toBe(to);
    expect(canTransition(from, to, role)).toBe(true);
  });

  it("refuses every other status, action and role combination", () => {
    const statuses = Object.values(ClaimStatus);
    const actions: ClaimAction[] = [
      "submit",
      "startReview",
      "withdraw",
      "requestMoreInfo",
      "approve",
      "reject",
      "reply",
    ];
    let refused = 0;
    for (const from of statuses) {
      for (const action of actions) {
        for (const role of [PH, A]) {
          const allowed = ALLOWED.find(([f, a, r]) => f === from && a === action && r === role);
          expect(nextStatus(from, action, role)).toBe(allowed ? allowed[3] : null);
          if (!allowed) refused++;
        }
      }
    }
    expect(refused).toBe(statuses.length * actions.length * 2 - ALLOWED.length);
  });

  it("refuses every status pair not in PRD 4.3, for both roles (T-SEC-7)", () => {
    for (const from of Object.values(ClaimStatus)) {
      for (const to of Object.values(ClaimStatus)) {
        for (const role of [PH, A]) {
          const expected = ALLOWED.some(([f, , r, t]) => f === from && r === role && t === to);
          expect(canTransition(from, to, role), `${from} → ${to} by ${role}`).toBe(expected);
        }
      }
    }
  });

  it("final statuses can never change", () => {
    for (const final of [Approved, Rejected, Withdrawn]) {
      for (const to of Object.values(ClaimStatus)) {
        expect(canTransition(final, to, PH)).toBe(false);
        expect(canTransition(final, to, A)).toBe(false);
      }
    }
  });
});
