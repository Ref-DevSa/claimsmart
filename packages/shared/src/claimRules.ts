import { daysBetween } from "./dates";
import type { ClaimType, DocType, PolicyType } from "./enums";

// The claims business rules that don't need a database. Pure functions: same
// input, same answer, so they are easy to test and safe to run in the browser too.

const CLAIM_TYPES: Record<PolicyType, ClaimType[]> = {
  Motor: ["MotorAccident", "MotorTheft", "MotorWindscreen"],
  Household: ["HouseholdBuilding", "HouseholdContents"],
};

/** BR1: the claim types a policy of this type can have. */
export function claimTypesFor(policyType: PolicyType): ClaimType[] {
  return CLAIM_TYPES[policyType];
}

/** BR2: why an incident date is not allowed, or null if it is fine. All dates "YYYY-MM-DD". */
export function checkIncidentDate(
  incidentDate: string,
  cover: { coverStart: string; coverEnd: string },
  today: string,
): "future" | "outsideCover" | null {
  if (incidentDate > today) return "future";
  if (incidentDate < cover.coverStart || incidentDate > cover.coverEnd) return "outsideCover";
  return null;
}

/** BR2: days after the incident before a report counts as late. */
export const LATE_NOTIFICATION_DAYS = 30;

export function isLateNotification(incidentDate: string, reportedOn: string): boolean {
  return daysBetween(incidentDate, reportedOn) > LATE_NOTIFICATION_DAYS;
}

/** BR15: more than R0 and not more than the sum insured. */
export function isClaimedAmountAllowed(claimedCents: number, sumInsuredCents: number): boolean {
  return Number.isInteger(claimedCents) && claimedCents > 0 && claimedCents <= sumInsuredCents;
}

// PRD 4.2: documents needed before a claim can be submitted. Each requirement is
// met by ANY of its document types. Labels complete the sentence
// "Before you can submit, please add: ..." (S5 design).
export interface Requirement {
  anyOf: DocType[];
  label: string;
}
const QUOTE_OR_INVOICE: Requirement = { anyOf: ["Quote", "Invoice"], label: "a quote or invoice" };
const PHOTO: Requirement = { anyOf: ["Photo"], label: "a photo of the damage" };
const POLICE_REPORT: Requirement = { anyOf: ["PoliceReport"], label: "a police report" };

const REQUIRED_DOCUMENTS: Record<ClaimType, Requirement[]> = {
  MotorAccident: [QUOTE_OR_INVOICE, PHOTO],
  MotorTheft: [POLICE_REPORT],
  MotorWindscreen: [QUOTE_OR_INVOICE],
  HouseholdBuilding: [QUOTE_OR_INVOICE, PHOTO],
  HouseholdContents: [QUOTE_OR_INVOICE],
};

/** Every document requirement for a claim type (S4 checklist). */
export function requiredDocuments(claimType: ClaimType): ReadonlyArray<Readonly<Requirement>> {
  return REQUIRED_DOCUMENTS[claimType];
}

/** Labels of the required documents still missing; empty when the claim can be submitted. */
export function missingDocuments(claimType: ClaimType, uploaded: DocType[]): string[] {
  return REQUIRED_DOCUMENTS[claimType]
    .filter((req) => !req.anyOf.some((type) => uploaded.includes(type)))
    .map((req) => req.label);
}
