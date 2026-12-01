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
