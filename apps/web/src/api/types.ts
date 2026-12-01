import type {
  ClaimEventAction,
  ClaimFlag,
  ClaimStatus,
  ClaimType,
  DecisionOutcome,
  DocType,
  ExtractionFieldName,
  ExtractionStatus,
  PolicyStatus,
  PolicyType,
  RejectReason,
  Role,
} from "@claimsmart/shared";

// What the API sends back (apps/api/src/services/claims/claimDto.ts).

export type InsuredItem =
  | { make: string; model: string; year: number; registration: string }
  | { address: string; cover: "Building" | "Contents" };

export interface Policy {
  id: string;
  policyNumber: string;
  type: PolicyType;
  status: PolicyStatus;
  coverStart: string;
  coverEnd: string;
  sumInsuredCents: number;
  excessCents: number;
  glassExcessCents: number | null;
  insuredItem: InsuredItem;
}

export interface ClaimSummary {
  id: string;
  claimNumber: string | null;
  claimType: ClaimType;
  status: ClaimStatus;
  incidentDate: string | null;
  claimedAmountCents: number;
  actionNeeded: boolean;
  updatedAt: string;
}

export type FieldValue = string | number | null;

export interface ExtractionField {
  name: ExtractionFieldName;
  suggestedValue: FieldValue;
  confidence: number | null;
  lowConfidence: boolean;
  confirmedValue: FieldValue;
  changedByPolicyholder: boolean;
}

export interface ClaimDocument {
  id: string;
  docType: DocType;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  extraction: {
    status: ExtractionStatus;
    analysedAt: string | null;
    fields: ExtractionField[];
  } | null;
}

export interface Decision {
  outcome: DecisionOutcome;
  reason: RejectReason | null;
  comment: string;
  approvedAmountCents: number | null;
  amountPayableCents: number | null;
  decidedAt: string;
}

export interface ClaimDetail extends ClaimSummary {
  policy: Policy & { applicableExcessCents: number };
  incident: {
    date: string | null;
    time: string | null;
    place: string | null;
    description: string | null;
    sapsCaseNumber: string | null;
  };
  flags: ClaimFlag[];
  decision: Decision | null;
  documents: ClaimDocument[];
  submittedAt: string | null;
  createdAt: string;
  version: number;
  /** Assessors only. */
  policyholder?: { name: string };
  assignedAssessor?: { id: string; name: string } | null;
}

export interface ClaimEvent {
  id: string;
  action: ClaimEventAction;
  fromStatus: ClaimStatus | null;
  toStatus: ClaimStatus | null;
  comment: string | null;
  actor: { name: string; role: Role };
  createdAt: string;
}

export interface Notice {
  code: string;
  message: string;
}
