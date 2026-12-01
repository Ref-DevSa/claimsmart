// Key terms from PRD 1.7 and plan Section 3.4.
// Frozen objects ("as const") instead of TypeScript `enum`: they are plain
// JavaScript, work the same in the browser and in Node, and give a type of the
// allowed values, e.g. ClaimStatus = "Draft" | "Submitted" | ...

export const ClaimStatus = Object.freeze({
  Draft: "Draft",
  Submitted: "Submitted",
  InReview: "InReview",
  MoreInfoNeeded: "MoreInfoNeeded",
  Approved: "Approved",
  Rejected: "Rejected",
  Withdrawn: "Withdrawn",
} as const);
export type ClaimStatus = (typeof ClaimStatus)[keyof typeof ClaimStatus];

export const ClaimType = Object.freeze({
  MotorAccident: "MotorAccident",
  MotorTheft: "MotorTheft",
  MotorWindscreen: "MotorWindscreen",
  HouseholdBuilding: "HouseholdBuilding",
  HouseholdContents: "HouseholdContents",
} as const);
export type ClaimType = (typeof ClaimType)[keyof typeof ClaimType];

export const Role = Object.freeze({
  Policyholder: "Policyholder",
  Assessor: "Assessor",
} as const);
export type Role = (typeof Role)[keyof typeof Role];

export const DocType = Object.freeze({
  Invoice: "Invoice",
  Quote: "Quote",
  Photo: "Photo",
  PoliceReport: "PoliceReport",
  Other: "Other",
} as const);
export type DocType = (typeof DocType)[keyof typeof DocType];

export const PolicyType = Object.freeze({
  Motor: "Motor",
  Household: "Household",
} as const);
export type PolicyType = (typeof PolicyType)[keyof typeof PolicyType];

export const PolicyStatus = Object.freeze({
  Active: "Active",
  Lapsed: "Lapsed",
  Cancelled: "Cancelled",
} as const);
export type PolicyStatus = (typeof PolicyStatus)[keyof typeof PolicyStatus];

export const HouseholdCover = Object.freeze({
  Building: "Building",
  Contents: "Contents",
} as const);
export type HouseholdCover = (typeof HouseholdCover)[keyof typeof HouseholdCover];

export const ClaimFlag = Object.freeze({
  LateNotification: "LateNotification",
  PossibleDuplicate: "PossibleDuplicate",
  LowConfidence: "LowConfidence",
  ChangedByPolicyholder: "ChangedByPolicyholder",
} as const);
export type ClaimFlag = (typeof ClaimFlag)[keyof typeof ClaimFlag];

export const DecisionOutcome = Object.freeze({
  Approve: "Approve",
  Reject: "Reject",
  RequestMoreInfo: "RequestMoreInfo",
} as const);
export type DecisionOutcome = (typeof DecisionOutcome)[keyof typeof DecisionOutcome];

// PRD BR6 reject reasons. The labels are the exact PRD wording for the screens.
export const RejectReason = Object.freeze({
  NotCoveredByPolicy: "NotCoveredByPolicy",
  IncidentOutsideCoverPeriod: "IncidentOutsideCoverPeriod",
  ExcessHigherThanLoss: "ExcessHigherThanLoss",
  InsufficientDocuments: "InsufficientDocuments",
  SuspectedMisrepresentation: "SuspectedMisrepresentation",
  Other: "Other",
} as const);
export type RejectReason = (typeof RejectReason)[keyof typeof RejectReason];

export const REJECT_REASON_LABELS: Readonly<Record<RejectReason, string>> = Object.freeze({
  NotCoveredByPolicy: "Not covered by policy",
  IncidentOutsideCoverPeriod: "Incident outside cover period",
  ExcessHigherThanLoss: "Excess higher than loss",
  InsufficientDocuments: "Insufficient documents",
  SuspectedMisrepresentation: "Suspected misrepresentation",
  Other: "Other",
});

// PRD BR12: every change to a claim writes one Claim event with one of these actions.
export const ClaimEventAction = Object.freeze({
  Created: "Created",
  Submitted: "Submitted",
  ReviewStarted: "ReviewStarted",
  ReviewTakenOver: "ReviewTakenOver",
  MoreInfoRequested: "MoreInfoRequested",
  ReplyAdded: "ReplyAdded",
  DocumentAdded: "DocumentAdded",
  Approved: "Approved",
  Rejected: "Rejected",
  Withdrawn: "Withdrawn",
} as const);
export type ClaimEventAction = (typeof ClaimEventAction)[keyof typeof ClaimEventAction];

export const ExtractionStatus = Object.freeze({
  Pending: "Pending",
  Done: "Done",
  Failed: "Failed",
  Skipped: "Skipped",
} as const);
export type ExtractionStatus = (typeof ExtractionStatus)[keyof typeof ExtractionStatus];

// PRD BR9: the four fields AI suggests from an invoice or quote.
export const ExtractionFieldName = Object.freeze({
  supplier: "supplier",
  documentDate: "documentDate",
  totalAmount: "totalAmount",
  description: "description",
} as const);
export type ExtractionFieldName = (typeof ExtractionFieldName)[keyof typeof ExtractionFieldName];
