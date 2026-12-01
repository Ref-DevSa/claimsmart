import {
  ExtractionFieldName,
  formatDate,
  formatRand,
  REJECT_REASON_LABELS,
} from "@claimsmart/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { assessorApi } from "../../api/assessor";
import { queryKeys, useClaim, useEvents } from "../../api/claims";
import { ApiError } from "../../api/client";
import type { ClaimDetail, ClaimDocument } from "../../api/types";
import { useAuth } from "../../auth/AuthProvider";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { DocumentViewer } from "../../components/DocumentViewer";
import { ErrorState } from "../../components/ErrorState";
import { FlagChip } from "../../components/FlagChip";
import { SparkleIcon } from "../../components/icons";
import { Skeleton } from "../../components/Skeleton";
import { StatusChip } from "../../components/StatusChip";
import { Timeline } from "../../components/Timeline";
import { confidenceWord, displayFieldValue, FIELD_LABELS, policyLabel } from "../../lib/format";
import { CLAIM_TYPE_LABELS } from "../../lib/labels";
import { NotFound } from "../public/NotFound";
import { DecisionModal } from "./DecisionModal";

// S8 (PRD 8.2, US14 to US16, US18): the document beside the AI-extracted and
// policyholder-confirmed details, with flags, the audit trail and the decision.

export function ClaimReview() {
  const { id = "" } = useParams();
  const { state } = useAuth();
  const me = state.status === "signedIn" ? state.user.id : "";
  const query = useClaim(id);
  const events = useEvents(id);
  const client = useQueryClient();
  const [deciding, setDeciding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (query.isPending)
    return (
      <div className="mx-auto max-w-7xl p-6">
        <Skeleton lines={5} label="Loading the claim" />
      </div>
    );
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404)
      return <NotFound variant="claimNotFound" />;
    return (
      <div className="mx-auto max-w-7xl p-6">
        <ErrorState onRetry={() => void query.refetch()} />
      </div>
    );
  }
  const claim = query.data;

  const refreshAll = (next?: ClaimDetail) => {
    if (next) client.setQueryData(queryKeys.claim(id), next);
    else void client.invalidateQueries({ queryKey: queryKeys.claim(id) });
    void client.invalidateQueries({ queryKey: queryKeys.events(id) });
    void client.invalidateQueries({ queryKey: ["queue"] });
    void client.invalidateQueries({ queryKey: ["summary"] });
  };

  async function startReview(takeOver: boolean) {
    setBusy(true);
    setNotice(null);
    try {
      refreshAll(await assessorApi.startReview(claim.id, takeOver));
    } catch (e) {
      setNotice(
        e instanceof ApiError ? e.message : "Something went wrong on our side. Please try again.",
      );
      refreshAll();
    } finally {
      setBusy(false);
    }
  }

  const assigned = claim.assignedAssessor ?? null;
  const mine = assigned?.id === me;
  const reviewing = claim.status === "InReview" || claim.status === "MoreInfoNeeded";
  const decided =
    claim.status === "Approved" || claim.status === "Rejected" || claim.status === "Withdrawn";
  const kind = policyLabel(claim.policy).split(" · ")[0];
  const glass = claim.claimType === "MotorWindscreen" && claim.policy.glassExcessCents !== null;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 sm:px-8">
      <Link to="/assessor" className="text-action underline-offset-4 hover:underline">
        ← Back to queue
      </Link>

      <Card className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{claim.claimNumber}</h1>
            <StatusChip status={claim.status} />
          </div>
          <p>Policyholder: {claim.policyholder?.name ?? "Unknown"}</p>
          <p>
            Policy: {claim.policy.policyNumber} ({kind})
          </p>
          <p>Assigned to: {assigned?.name ?? "Unassigned"}</p>
          {claim.flags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {claim.flags.map((f) => (
                <FlagChip key={f} flag={f} />
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col items-start gap-2 lg:items-end">
          {claim.status === "Submitted" && (
            <Button loading={busy} loadingLabel="Starting…" onClick={() => startReview(false)}>
              Start review
            </Button>
          )}
          {reviewing && mine && claim.status === "InReview" && (
            <Button onClick={() => setDeciding(true)}>Make a decision</Button>
          )}
          {reviewing && mine && claim.status === "MoreInfoNeeded" && (
            <p className="text-muted">Waiting for the policyholder's reply.</p>
          )}
          {reviewing && !mine && (
            <Button
              variant="secondary"
              loading={busy}
              loadingLabel="Taking over…"
              onClick={() => startReview(true)}
            >
              Take over review
            </Button>
          )}
        </div>
      </Card>

      {notice && (
        <p role="alert" className="rounded-control bg-warning-bg px-4 py-3 text-warning">
          {notice}
        </p>
      )}

      {decided && claim.decision && (
        <Card className="flex flex-col gap-1">
          {claim.status === "Approved" ? (
            <p className="font-semibold tabular-nums">
              Approved amount {formatRand(claim.decision.approvedAmountCents ?? 0)} · Excess{" "}
              {formatRand(claim.policy.applicableExcessCents)} · Amount payable{" "}
              {formatRand(claim.decision.amountPayableCents ?? 0)}
            </p>
          ) : (
            claim.decision.reason && (
              <p className="font-semibold">Reason: {REJECT_REASON_LABELS[claim.decision.reason]}</p>
            )
          )}
          <p className="text-muted">{claim.decision.comment}</p>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
        <section aria-labelledby="docs-title" className="flex flex-col gap-3">
          <h2 id="docs-title" className="text-lg font-semibold">
            Documents
          </h2>
          <DocumentViewer claimId={claim.id} documents={claim.documents} />
        </section>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-1">
            <h2 className="font-semibold">Policy</h2>
            <p>
              Cover: {formatDate(claim.policy.coverStart)} – {formatDate(claim.policy.coverEnd)}
            </p>
            <p className="tabular-nums">Sum insured: {formatRand(claim.policy.sumInsuredCents)}</p>
            <p className="tabular-nums">
              Excess: {formatRand(claim.policy.applicableExcessCents)}
              {glass ? " (glass excess)" : ""}
            </p>
          </Card>
          <Card className="flex flex-col gap-1">
            <h2 className="font-semibold">Incident</h2>
            <p>
              {CLAIM_TYPE_LABELS[claim.claimType]} ·{" "}
              {claim.incident.date ? formatDate(claim.incident.date) : "No date"} ·{" "}
              {claim.incident.place}
            </p>
            {claim.incident.sapsCaseNumber && (
              <p>SAPS case number: {claim.incident.sapsCaseNumber}</p>
            )}
            <p className="text-muted">{claim.incident.description}</p>
          </Card>
          {claim.documents
            .filter((d) => d.docType === "Invoice" || d.docType === "Quote")
            .map((doc) => (
              <ExtractedData key={doc.id} document={doc} />
            ))}
          <p className="text-lg font-bold tabular-nums">
            Claimed amount: {formatRand(claim.claimedAmountCents)}
          </p>
        </div>
      </div>

      <section aria-labelledby="audit-title" className="flex flex-col gap-3">
        <Card className="flex flex-col gap-3">
          <h2 id="audit-title" className="text-lg font-semibold">
            Audit trail
          </h2>
          {events.isPending ? (
            <Skeleton lines={2} label="Loading the audit trail" />
          ) : events.isError ? (
            <ErrorState onRetry={() => void events.refetch()} />
          ) : (
            <Timeline events={events.data} label="Audit trail" />
          )}
        </Card>
      </section>

      {deciding && (
        <DecisionModal
          claim={claim}
          onClose={() => setDeciding(false)}
          onDone={(next) => {
            setDeciding(false);
            refreshAll(next);
          }}
        />
      )}
    </div>
  );
}

/** BR10: the AI's value next to the policyholder's, with confidence and changes marked. */
function ExtractedData({ document }: { document: ClaimDocument }) {
  const fields = document.extraction?.fields ?? [];
  return (
    <Card className="flex flex-col gap-2">
      <h2 className="font-semibold">Extracted data</h2>
      <div className="overflow-x-auto">
        <table
          aria-label={`Extracted data from ${document.originalFileName}`}
          className="w-full min-w-[420px] border-collapse text-sm"
        >
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="py-2 pr-3 font-semibold">
                Field
              </th>
              <th scope="col" className="py-2 pr-3 font-semibold">
                <span className="inline-flex items-center gap-1 text-ai">
                  <SparkleIcon size={14} />
                  Suggested by AI
                </span>
              </th>
              <th scope="col" className="py-2 pr-3 font-semibold">
                Confirmed by policyholder
              </th>
              <th scope="col" className="py-2 font-semibold">
                Confidence
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.values(ExtractionFieldName).map((name) => {
              const f = fields.find((x) => x.name === name);
              return (
                <tr key={name} className="border-t border-border align-top">
                  <th scope="row" className="py-2 pr-3 text-left font-semibold">
                    {FIELD_LABELS[name]}
                  </th>
                  <td className="py-2 pr-3 text-ai tabular-nums">
                    {displayFieldValue(name, f?.suggestedValue ?? null)}
                  </td>
                  <td className="py-2 pr-3 tabular-nums">
                    {displayFieldValue(name, f?.confirmedValue ?? null)}
                    {f?.changedByPolicyholder && (
                      <span className="mt-1 block">
                        <FlagChip flag="ChangedByPolicyholder" />
                      </span>
                    )}
                  </td>
                  <td className={`py-2 ${f?.lowConfidence ? "font-semibold text-warning" : ""}`}>
                    {confidenceWord(f?.confidence ?? null)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
