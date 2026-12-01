import {
  applicableExcess,
  ClaimStatus,
  LOW_CONFIDENCE_THRESHOLD,
  toDateString,
  type Role,
} from "@claimsmart/shared";
import { effectiveStatus, FIELD_NAMES } from "../extraction/fields";
import type { ClaimDocumentRecord, ClaimRecord, PolicyRecord } from "../../models";

// What the API sends back. Records are never sent as they are: we choose each
// field, so internal details (blob names, who decided, version numbers we don't
// want to expose) can't leak by accident when a model gains a new field.

type WithId<T> = T & { _id: { toString(): string } };

export function toPolicyDto(policy: WithId<PolicyRecord>) {
  return {
    id: policy._id.toString(),
    policyNumber: policy.policyNumber,
    type: policy.type,
    status: policy.status,
    coverStart: toDateString(policy.coverStart),
    coverEnd: toDateString(policy.coverEnd),
    sumInsuredCents: policy.sumInsuredCents,
    excessCents: policy.excessCents,
    glassExcessCents: policy.glassExcessCents ?? null,
    insuredItem: policy.insuredItem,
  };
}

export function toDocumentDto(doc: WithId<ClaimDocumentRecord>, now = new Date()) {
  const extraction = doc.extraction
    ? {
        // A read that never finished shows as Failed, so the person can retry (T-EXT-4).
        status: effectiveStatus(doc.extraction, now),
        analysedAt: doc.extraction.analysedAt ?? null,
        fields: FIELD_NAMES.flatMap((name) => {
          const f = doc.extraction!.fields?.find((x) => x.name === name);
          if (!f) return [];
          const confidence = f.confidence ?? null;
          return [
            {
              name,
              suggestedValue: f.suggestedValue ?? null,
              confidence,
              // BR10: shown as "Low confidence. Please check carefully".
              lowConfidence: confidence !== null && confidence < LOW_CONFIDENCE_THRESHOLD,
              confirmedValue: f.confirmedValue ?? null,
              changedByPolicyholder: f.changedByPolicyholder ?? false,
            },
          ];
        }),
      }
    : null;
  return {
    id: doc._id.toString(),
    docType: doc.docType,
    originalFileName: doc.originalFileName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    uploadedAt: doc.uploadedAt,
    extraction,
  };
}

function incidentDto(incident: ClaimRecord["incident"]) {
  return {
    date: incident?.date ? toDateString(incident.date) : null,
    time: incident?.time ?? null,
    place: incident?.place ?? null,
    description: incident?.description ?? null,
    sapsCaseNumber: incident?.sapsCaseNumber ?? null,
  };
}

export function toClaimSummaryDto(claim: WithId<ClaimRecord>) {
  return {
    id: claim._id.toString(),
    claimNumber: claim.claimNumber ?? null,
    claimType: claim.claimType,
    status: claim.status,
    incidentDate: claim.incident?.date ? toDateString(claim.incident.date) : null,
    claimedAmountCents: claim.claimedAmountCents,
    actionNeeded: claim.status === ClaimStatus.MoreInfoNeeded,
    updatedAt: claim.updatedAt,
  };
}

export function toClaimDto(
  claim: WithId<ClaimRecord>,
  policy: WithId<PolicyRecord>,
  documents: WithId<ClaimDocumentRecord>[],
  viewerRole: Role,
  /** Names only assessors see (S8): never sent to policyholders. */
  people: {
    policyholderName?: string;
    assignedAssessor?: { id: string; name: string } | null;
  } = {},
) {
  const decision = claim.decision
    ? {
        outcome: claim.decision.outcome,
        reason: claim.decision.reason ?? null,
        comment: claim.decision.comment,
        approvedAmountCents: claim.decision.approvedAmountCents ?? null,
        amountPayableCents: claim.decision.amountPayableCents ?? null,
        decidedAt: claim.decision.decidedAt,
        // Assessors see who decided; policyholders see the decision itself.
        ...(viewerRole === "Assessor" ? { decidedBy: claim.decision.decidedBy?.toString() } : {}),
      }
    : null;

  return {
    ...toClaimSummaryDto(claim),
    policy: {
      ...toPolicyDto(policy),
      applicableExcessCents: applicableExcess(policy, claim.claimType),
    },
    incident: incidentDto(claim.incident),
    flags: claim.flags,
    decision,
    documents: documents.map((d) => toDocumentDto(d)),
    submittedAt: claim.submittedAt ?? null,
    createdAt: claim.createdAt,
    version: claim.version,
    ...(viewerRole === "Assessor"
      ? {
          policyholder: { name: people.policyholderName ?? "Unknown" },
          assignedAssessor: people.assignedAssessor ?? null,
        }
      : {}),
  };
}
