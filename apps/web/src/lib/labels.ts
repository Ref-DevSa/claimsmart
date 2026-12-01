import type { ClaimFlag, ClaimStatus, ClaimType, DocType } from "@claimsmart/shared";

// The words people see for the code names (PRD 1.7, 4.2, 4.3, 8.3).

export const STATUS_LABELS: Record<ClaimStatus, string> = {
  Draft: "Draft",
  Submitted: "Submitted",
  InReview: "In review",
  MoreInfoNeeded: "More info needed",
  Approved: "Approved",
  Rejected: "Rejected",
  Withdrawn: "Withdrawn",
};

export const CLAIM_TYPE_LABELS: Record<ClaimType, string> = {
  MotorAccident: "Accident",
  MotorTheft: "Theft or hijacking",
  MotorWindscreen: "Windscreen",
  HouseholdBuilding: "Building damage",
  HouseholdContents: "Contents loss or damage",
};

export const FLAG_LABELS: Record<ClaimFlag, string> = {
  LateNotification: "Late notification",
  PossibleDuplicate: "Possible duplicate",
  LowConfidence: "Low confidence",
  ChangedByPolicyholder: "Changed by policyholder",
};

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  Invoice: "Invoice",
  Quote: "Quote",
  Photo: "Photo of damage",
  PoliceReport: "Police report",
  Other: "Other",
};
