import { formatDate, formatRand, nextStatus, REJECT_REASON_LABELS } from "@claimsmart/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { claimsApi, queryKeys, useClaim, useEvents } from "../../api/claims";
import { ApiError } from "../../api/client";
import type { ClaimDetail, ClaimDocument } from "../../api/types";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { DocumentPreview } from "../../components/DocumentPreview";
import { DocumentUpload } from "../../components/DocumentUpload";
import { ErrorState } from "../../components/ErrorState";
import { Modal } from "../../components/Modal";
import { Skeleton } from "../../components/Skeleton";
import { StatusChip } from "../../components/StatusChip";
import { TextArea } from "../../components/TextArea";
import { Timeline } from "../../components/Timeline";
import { policyLabel } from "../../lib/format";
import { CLAIM_TYPE_LABELS, DOC_TYPE_LABELS } from "../../lib/labels";
import { NotFound } from "../public/NotFound";

// S6 (PRD 8.2, US10 to US12) with M1 (preview), M2 (withdraw) and M3 (reply).

export function ClaimDetails() {
  const { id = "" } = useParams();
  const query = useClaim(id);
  const events = useEvents(id);
  const client = useQueryClient();
  const [modal, setModal] = useState<"withdraw" | "reply" | null>(null);
  const [preview, setPreview] = useState<ClaimDocument | null>(null);

  if (query.isPending)
    return (
      <div className="mx-auto max-w-2xl p-6">
        <Skeleton lines={4} label="Loading your claim" />
      </div>
    );
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404)
      return <NotFound variant="claimNotFound" />;
    return (
      <div className="mx-auto max-w-2xl p-6">
        <ErrorState onRetry={() => void query.refetch()} />
      </div>
    );
  }
  const claim = query.data;

  const updated = (next: ClaimDetail) => {
    client.setQueryData(queryKeys.claim(id), next);
    void client.invalidateQueries({ queryKey: queryKeys.events(id) });
    void client.invalidateQueries({ queryKey: queryKeys.claims });
    setModal(null);
  };
  const canWithdraw = nextStatus(claim.status, "withdraw", "Policyholder") !== null;
  const glass = claim.claimType === "MotorWindscreen" && claim.policy.glassExcessCents !== null;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pb-16 pt-6 sm:px-8">
      <Link to="/policyholder" className="text-action underline-offset-4 hover:underline">
        ← My claims
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{claim.claimNumber ?? "Draft"}</h1>
        <StatusChip
          status={claim.status}
          label={claim.status === "Withdrawn" ? "Withdrawn by you" : undefined}
        />
      </div>
      {claim.status === "Submitted" && (
        <p className="text-muted">Submitted: waiting for an assessor</p>
      )}
      {claim.status === "Draft" && (
        <Link
          to={`/claims/${claim.id}/edit/incident`}
          className="font-semibold text-action underline-offset-4 hover:underline"
        >
          Continue your claim
        </Link>
      )}

      {claim.status === "MoreInfoNeeded" && claim.decision && (
        <section
          aria-labelledby="action-title"
          className="flex flex-col gap-3 rounded-card border-2 border-warning bg-warning-bg p-4 text-ink"
        >
          <h2 id="action-title" className="font-semibold text-warning">
            Action needed
          </h2>
          <p>Your assessor asked for more information:</p>
          <blockquote className="border-l-4 border-warning pl-3 italic">
            “{claim.decision.comment}”
          </blockquote>
          <div>
            <Button onClick={() => setModal("reply")}>Reply</Button>
          </div>
        </section>
      )}

      <Card className="flex flex-col gap-1">
        <p className="font-semibold">
          {policyLabel(claim.policy)} · {CLAIM_TYPE_LABELS[claim.claimType]}
        </p>
        <p className="text-muted">
          Incident: {claim.incident.date ? formatDate(claim.incident.date) : "No date yet"}
          {claim.incident.place ? `, ${claim.incident.place}` : ""}
        </p>
        <p className="tabular-nums">Claimed amount: {formatRand(claim.claimedAmountCents)}</p>
      </Card>

      {(claim.status === "Approved" || claim.status === "Rejected") && claim.decision && (
        <section aria-label="Outcome">
          <Card className="flex flex-col gap-1">
            {claim.status === "Approved" ? (
              <>
                <p className="tabular-nums">
                  Approved amount: {formatRand(claim.decision.approvedAmountCents ?? 0)}
                </p>
                <p className="tabular-nums">
                  {glass ? "Your glass excess" : "Your excess"}:{" "}
                  {formatRand(claim.policy.applicableExcessCents)}
                </p>
                <p className="text-lg font-bold tabular-nums">
                  Amount payable: {formatRand(claim.decision.amountPayableCents ?? 0)}
                </p>
              </>
            ) : (
              <p className="font-semibold">
                Reason:{" "}
                {claim.decision.reason ? REJECT_REASON_LABELS[claim.decision.reason] : "Other"}
              </p>
            )}
            <p className="text-muted">{claim.decision.comment}</p>
          </Card>
        </section>
      )}

      <section aria-labelledby="docs-title" className="flex flex-col gap-2">
        <h2 id="docs-title" className="font-semibold">
          Documents
        </h2>
        {claim.documents.length === 0 ? (
          <p className="text-muted">No documents.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {claim.documents.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="break-all">{doc.originalFileName}</span> ·{" "}
                  <span className="text-muted">{DOC_TYPE_LABELS[doc.docType]}</span>
                </span>
                <Button
                  variant="link"
                  aria-label={`Preview ${doc.originalFileName}`}
                  onClick={() => setPreview(doc)}
                >
                  Preview
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="timeline-title" className="flex flex-col gap-3">
        <h2 id="timeline-title" className="font-semibold">
          What happened so far
        </h2>
        {events.isPending ? (
          <Skeleton lines={2} label="Loading the timeline" />
        ) : events.isError ? (
          <ErrorState onRetry={() => void events.refetch()} />
        ) : (
          <Timeline events={events.data} />
        )}
      </section>

      {canWithdraw && (
        <div>
          <Button variant="link" className="text-danger" onClick={() => setModal("withdraw")}>
            Withdraw claim
          </Button>
        </div>
      )}

      {modal === "withdraw" && (
        <WithdrawModal claim={claim} onClose={() => setModal(null)} onDone={updated} />
      )}
      {modal === "reply" && (
        <ReplyModal claim={claim} onClose={() => setModal(null)} onDone={updated} />
      )}
      {preview && (
        <DocumentPreview claimId={claim.id} document={preview} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}

function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: () => Promise<ClaimDetail>, onDone: (c: ClaimDetail) => void) {
    setBusy(true);
    setError(null);
    try {
      onDone(await action());
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Something went wrong on our side. Please try again.",
      );
      setBusy(false);
    }
  }
  return { busy, error, run };
}

/** M2 */
function WithdrawModal({
  claim,
  onClose,
  onDone,
}: {
  claim: ClaimDetail;
  onClose(): void;
  onDone(c: ClaimDetail): void;
}) {
  const { busy, error, run } = useAction();
  return (
    <Modal
      title={`Withdraw claim ${claim.claimNumber}?`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep my claim
          </Button>
          <Button
            variant="danger"
            loading={busy}
            loadingLabel="Withdrawing…"
            onClick={() => run(() => claimsApi.withdraw(claim.id), onDone)}
          >
            Withdraw claim
          </Button>
        </>
      }
    >
      <p>
        You won't be able to undo this. If you need to claim again, you'll have to start a new
        claim.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-danger">
          {error}
        </p>
      )}
    </Modal>
  );
}

/** M3 (US11): a comment and/or new documents, then the claim goes back to In review. */
function ReplyModal({
  claim,
  onClose,
  onDone,
}: {
  claim: ClaimDetail;
  onClose(): void;
  onDone(c: ClaimDetail): void;
}) {
  const client = useQueryClient();
  const { busy, error, run } = useAction();
  const [comment, setComment] = useState("");
  return (
    <Modal
      title="Reply to your assessor"
      onClose={onClose}
      footer={
        <Button
          loading={busy}
          loadingLabel="Sending…"
          onClick={() => run(() => claimsApi.reply(claim.id, comment.trim() || undefined), onDone)}
        >
          Send reply
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <blockquote className="rounded-control bg-bg px-3 py-2 text-muted">
          “{claim.decision?.comment}”
        </blockquote>
        <TextArea
          label="Your reply"
          value={comment}
          rows={4}
          onChange={(e) => setComment(e.target.value)}
        />
        <DocumentUpload
          claimId={claim.id}
          count={claim.documents.length}
          defaultType="Photo"
          onUploaded={() => void client.invalidateQueries({ queryKey: queryKeys.claim(claim.id) })}
        />
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
