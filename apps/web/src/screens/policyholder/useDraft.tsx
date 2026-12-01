import { useQueryClient } from "@tanstack/react-query";
import { useCallback, type ReactNode } from "react";
import { Navigate } from "react-router";
import { queryKeys, useClaim } from "../../api/claims";
import { ApiError } from "../../api/client";
import type { ClaimDetail } from "../../api/types";
import { ErrorState } from "../../components/ErrorState";
import { Skeleton } from "../../components/Skeleton";
import { NotFound } from "../public/NotFound";

/**
 * For the claim form steps (S3 to S5): loads the claim, and if it is no longer a
 * Draft opens its details page instead (T-NAV-4). Returns either the claim or the
 * screen to show while loading / on error.
 */
export function useDraft(
  id: string,
):
  | { claim: ClaimDetail; refresh(): void; gate?: undefined }
  | { claim?: undefined; refresh(): void; gate: ReactNode } {
  const query = useClaim(id);
  const client = useQueryClient();
  const refresh = useCallback(() => {
    void client.invalidateQueries({ queryKey: queryKeys.claim(id) });
    void client.invalidateQueries({ queryKey: queryKeys.claims });
  }, [client, id]);

  if (query.isPending) {
    return {
      refresh,
      gate: (
        <div className="mx-auto max-w-2xl p-6">
          <Skeleton lines={4} label="Loading your claim" />
        </div>
      ),
    };
  }
  if (query.isError) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return {
      refresh,
      gate: notFound ? (
        <NotFound variant="claimNotFound" />
      ) : (
        <div className="mx-auto max-w-2xl p-6">
          <ErrorState onRetry={() => void query.refetch()} />
        </div>
      ),
    };
  }
  if (query.data.status !== "Draft")
    return { refresh, gate: <Navigate to={`/claims/${id}`} replace /> };
  return { claim: query.data, refresh };
}

export const STEPS = ["What happened", "Documents", "Review"];
