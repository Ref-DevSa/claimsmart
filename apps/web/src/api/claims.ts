import type { ClaimType, DocType } from "@claimsmart/shared";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { ClaimDetail, ClaimDocument, ClaimEvent, ClaimSummary, Notice, Policy } from "./types";

// The policyholder's API calls (plan 10.1) and the React Query hooks that cache them.

export const queryKeys = {
  policies: ["policies"] as const,
  claims: ["claims"] as const,
  claim: (id: string) => ["claim", id] as const,
  events: (id: string) => ["events", id] as const,
};

/** How often to check whether the AI has finished reading (plan 10.3). */
export const EXTRACTION_POLL_MS = import.meta.env.MODE === "test" ? 50 : 2000;

export const usePolicies = () =>
  useQuery({ queryKey: queryKeys.policies, queryFn: () => apiFetch<Policy[]>("/policies") });

export const useClaims = () =>
  useQuery({ queryKey: queryKeys.claims, queryFn: () => apiFetch<ClaimSummary[]>("/claims") });

export const useClaim = (id: string) =>
  useQuery({
    queryKey: queryKeys.claim(id),
    queryFn: () => apiFetch<ClaimDetail>(`/claims/${id}`),
    // While a document is being read, check back until the suggestions arrive.
    refetchInterval: (query) =>
      query.state.data?.documents.some((d) => d.extraction?.status === "Pending")
        ? EXTRACTION_POLL_MS
        : false,
  });

export const useEvents = (id: string) =>
  useQuery({
    queryKey: queryKeys.events(id),
    queryFn: () => apiFetch<ClaimEvent[]>(`/claims/${id}/events`),
  });

export const claimsApi = {
  create: (policyId: string, claimType: ClaimType) =>
    apiFetch<ClaimDetail>("/claims", { method: "POST", json: { policyId, claimType } }),

  update: (
    id: string,
    body: { incident?: Record<string, string | null>; claimedAmountCents?: number },
  ) =>
    apiFetch<{ claim: ClaimDetail; notices: Notice[] }>(`/claims/${id}`, {
      method: "PATCH",
      json: body,
    }),

  remove: (id: string) => apiFetch<void>(`/claims/${id}`, { method: "DELETE" }),

  submit: (id: string) =>
    apiFetch<ClaimDetail>(`/claims/${id}/submit`, {
      method: "POST",
      json: { declarationAccepted: true },
    }),

  withdraw: (id: string, comment?: string) =>
    apiFetch<ClaimDetail>(`/claims/${id}/withdraw`, {
      method: "POST",
      json: comment ? { comment } : {},
    }),

  reply: (id: string, comment?: string) =>
    apiFetch<ClaimDetail>(`/claims/${id}/replies`, {
      method: "POST",
      json: comment ? { comment } : {},
    }),

  upload: (id: string, file: File, docType: DocType) => {
    const form = new FormData();
    form.append("docType", docType);
    form.append("file", file);
    return apiFetch<ClaimDocument>(`/claims/${id}/documents`, { method: "POST", body: form });
  },

  confirmFields: (
    id: string,
    docId: string,
    fields: Array<{ name: string; value: string | number }>,
  ) =>
    apiFetch<ClaimDocument>(`/claims/${id}/documents/${docId}/fields`, {
      method: "PUT",
      json: { fields },
    }),

  retryExtraction: (id: string, docId: string) =>
    apiFetch<ClaimDocument>(`/claims/${id}/documents/${docId}/extraction`, { method: "POST" }),

  documentLink: (id: string, docId: string) =>
    apiFetch<{ url: string; expiresAt: string }>(`/claims/${id}/documents/${docId}/link`),
};
