import { formatDate } from "@claimsmart/shared";
import { Link } from "react-router";
import { useClaims, usePolicies } from "../../api/claims";
import type { ClaimSummary } from "../../api/types";
import { useAuth } from "../../auth/AuthProvider";
import { AmountDisplay } from "../../components/AmountDisplay";
import { Card } from "../../components/Card";
import { ErrorState } from "../../components/ErrorState";
import { Skeleton } from "../../components/Skeleton";
import { StatusChip } from "../../components/StatusChip";
import { excessText, formatOptionalDate, insuredItemText, policyLabel } from "../../lib/format";
import { CLAIM_TYPE_LABELS } from "../../lib/labels";

// S2 (PRD 8.2, US3): the policyholder's home screen.

const linkButton =
  "inline-flex h-12 items-center justify-center rounded-control bg-action px-6 font-semibold text-surface hover:bg-action-hover";

export function MyClaims() {
  const { state } = useAuth();
  const policies = usePolicies();
  const claims = useClaims();
  const firstName = state.status === "signedIn" ? state.user.fullName.split(" ")[0] : "";
  const hasActivePolicy = policies.data?.some((p) => p.status === "Active") ?? false;

  const failed = policies.isError || claims.isError;
  const loading = policies.isPending || claims.isPending;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-32 pt-6 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Hello, {firstName}</h1>

      {failed ? (
        <ErrorState
          onRetry={() => {
            void policies.refetch();
            void claims.refetch();
          }}
        />
      ) : loading ? (
        <Skeleton lines={4} label="Loading your policies and claims" />
      ) : (
        <>
          <section aria-labelledby="policies-title" className="flex flex-col gap-3">
            <h2 id="policies-title" className="text-lg font-semibold">
              My policies
            </h2>
            {!hasActivePolicy && (
              <p className="rounded-control bg-warning-bg px-4 py-3 text-warning">
                You don't have any active policies. Please contact your insurer.
              </p>
            )}
            {policies.data!.map((policy) => (
              <Card key={policy.id} className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{policyLabel(policy)}</p>
                  {policy.status !== "Active" && (
                    <span className="rounded-full bg-st-neutral-bg px-2 py-0.5 text-sm font-semibold text-st-neutral">
                      {policy.status}
                    </span>
                  )}
                </div>
                <p>{insuredItemText(policy)}</p>
                <p className="text-sm text-muted">
                  Cover: {formatDate(policy.coverStart)} – {formatDate(policy.coverEnd)}
                </p>
                <p className="text-sm text-muted">{excessText(policy)}</p>
              </Card>
            ))}
          </section>

          <section aria-labelledby="claims-title" className="flex flex-col gap-3">
            <h2 id="claims-title" className="text-lg font-semibold">
              My claims
            </h2>
            {claims.data!.length === 0 ? (
              <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-border bg-surface px-6 py-10 text-center">
                <p className="text-muted">You haven't made any claims yet.</p>
                {hasActivePolicy && (
                  <Link to="/claims/new" className={linkButton}>
                    Start a claim
                  </Link>
                )}
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {claims.data!.map((claim) => (
                  <li key={claim.id}>
                    <ClaimCard claim={claim} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {hasActivePolicy && (
        <div className="fixed inset-x-0 bottom-0 border-t border-border bg-surface px-4 pb-5 pt-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
          <div className="mx-auto max-w-3xl">
            <Link to="/claims/new" className={`${linkButton} w-full sm:w-auto`}>
              Start a claim
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function ClaimCard({ claim }: { claim: ClaimSummary }) {
  const isDraft = claim.status === "Draft";
  return (
    <Link
      to={isDraft ? `/claims/${claim.id}/edit/incident` : `/claims/${claim.id}`}
      className={`flex flex-col gap-2 rounded-card bg-surface p-4 hover:border-action ${claim.actionNeeded ? "border-2 border-warning" : "border border-border"}`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-semibold">{claim.claimNumber ?? "Draft"}</span>
        {claim.actionNeeded && (
          <span className="rounded-full bg-danger px-2.5 py-0.5 text-xs font-bold text-surface">
            Action needed
          </span>
        )}
      </span>
      <span className="text-sm text-muted">
        {CLAIM_TYPE_LABELS[claim.claimType]} · {formatOptionalDate(claim.incidentDate)} ·{" "}
        <AmountDisplay cents={claim.claimedAmountCents} className="font-semibold text-ink" />
      </span>
      <span className="flex items-center justify-between gap-2">
        <StatusChip status={claim.status} />
        {isDraft && <span className="font-semibold text-action">Continue</span>}
      </span>
    </Link>
  );
}
