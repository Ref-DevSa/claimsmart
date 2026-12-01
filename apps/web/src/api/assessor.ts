import type { ClaimFlag, ClaimStatus, ClaimType, DecisionInput } from "@claimsmart/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { ClaimDetail } from "./types";

// The assessor's API calls (plan 10.1, US13 to US16).

export interface QueueItem {
  id: string;
  claimNumber: string | null;
  policyholderName: string;
  claimType: ClaimType;
  incidentDate: string | null;
  claimedAmountCents: number;
  flags: ClaimFlag[];
  status: ClaimStatus;
  assignedAssessor: { id: string; name: string } | null;
  submittedAt: string | null;
  daysSinceSubmitted: number | null;
}

export interface QueueResult {
  page: number;
  pageSize: number;
  total: number;
  items: QueueItem[];
}

export interface QueueSummary {
  submitted: number;
  inReview: number;
  moreInfoNeeded: number;
  decidedThisWeek: number;
}

export const assessorKeys = {
  queue: (query: string) => ["queue", query] as const,
  summary: ["summary"] as const,
};

/** `query` is the API's query string, e.g. "status=Submitted,InReview&page=2". */
export const useQueue = (query: string) =>
  useQuery({
    queryKey: assessorKeys.queue(query),
    queryFn: () => apiFetch<QueueResult>(`/assessor/claims${query ? `?${query}` : ""}`),
    // Keep showing the current page while the next one loads.
    placeholderData: keepPreviousData,
  });

export const useQueueSummary = () =>
  useQuery({
    queryKey: assessorKeys.summary,
    queryFn: () => apiFetch<QueueSummary>("/assessor/summary"),
  });

export const assessorApi = {
  startReview: (id: string, takeOver = false) =>
    apiFetch<ClaimDetail>(`/assessor/claims/${id}/start-review`, {
      method: "POST",
      json: takeOver ? { takeOver: true } : {},
    }),
  decide: (id: string, decision: DecisionInput) =>
    apiFetch<ClaimDetail>(`/assessor/claims/${id}/decision`, { method: "POST", json: decision }),
};
