import {
  formatDate,
  formatRand,
  isLateNotification,
  missingDocuments,
  todayInSouthAfrica,
} from "@claimsmart/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { claimsApi, queryKeys } from "../../api/claims";
import { ApiError } from "../../api/client";
import type { ClaimDetail } from "../../api/types";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Checkbox } from "../../components/Checkbox";
import { FlagChip } from "../../components/FlagChip";
import { CheckCircleIcon } from "../../components/icons";
import { StatusChip } from "../../components/StatusChip";
import { StepIndicator } from "../../components/StepIndicator";
import { useOnline } from "../../hooks/useOnline";
import { displayFieldValue, insuredItemText, policyLabel } from "../../lib/format";
import { CLAIM_TYPE_LABELS, DOC_TYPE_LABELS } from "../../lib/labels";
import { STEPS, useDraft } from "./useDraft";

// S5 (PRD 8.2, US9): step 3, check everything, accept the declaration, submit.

export function excessSentence(claim: ClaimDetail): string {
  const glass = claim.claimType === "MotorWindscreen" && claim.policy.glassExcessCents !== null;
  return glass
    ? `Your glass excess: ${formatRand(claim.policy.applicableExcessCents)}. This is the amount you pay yourself for windscreen claims.`
    : `Your excess: ${formatRand(claim.policy.applicableExcessCents)}. This is the amount you pay yourself.`;
}

export function ReviewStep() {
  const { id = "" } = useParams();
  const [submitted, setSubmitted] = useState<ClaimDetail | null>(null);
  if (submitted) return <Submitted claim={submitted} />;
  return <Review id={id} onSubmitted={setSubmitted} />;
}

function Review({ id, onSubmitted }: { id: string; onSubmitted(claim: ClaimDetail): void }) {
  const draft = useDraft(id);
  const client = useQueryClient();
  const online = useOnline();
  const [declared, setDeclared] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!draft.claim) return <>{draft.gate}</>;
  const { claim } = draft;

  const missing = missingDocuments(
    claim.claimType,
    claim.documents.map((d) => d.docType),
  );
  const late = claim.incident.date
    ? isLateNotification(claim.incident.date, todayInSouthAfrica())
    : false;
  const readable = claim.documents.filter((d) => d.docType === "Invoice" || d.docType === "Quote");
  const edit = (step: string) => `/claims/${claim.id}/edit/${step}`;

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const result = await claimsApi.submit(claim.id);
      client.setQueryData(queryKeys.claim(claim.id), result);
      void client.invalidateQueries({ queryKey: queryKeys.claims });
      onSubmitted(result);
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Something went wrong on our side. Please try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 pb-16 pt-6 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Your claim</h1>
      <StepIndicator current={3} steps={STEPS} />

      <Summary title="Policy" editTo={edit("incident")}>
        <p>
          {policyLabel(claim.policy)} · {insuredItemText(claim.policy)}
        </p>
      </Summary>
      <Summary title="What happened" editTo={edit("incident")}>
        <p>
          {CLAIM_TYPE_LABELS[claim.claimType]} ·{" "}
          {claim.incident.date ? formatDate(claim.incident.date) : "No date"} ·{" "}
          {claim.incident.place}
        </p>
        <p className="text-muted">{claim.incident.description}</p>
      </Summary>
      <Summary title="Documents" editTo={edit("documents")}>
        {claim.documents.length === 0 ? (
          <p className="text-muted">No documents yet.</p>
        ) : (
          <ul>
            {claim.documents.map((d) => (
              <li key={d.id}>
                {d.originalFileName} ({DOC_TYPE_LABELS[d.docType]})
              </li>
            ))}
          </ul>
        )}
      </Summary>
      <Summary title="Amounts" editTo={edit("documents")}>
        {readable.map((d) => {
          const value = (name: "supplier" | "totalAmount") =>
            d.extraction?.fields.find((f) => f.name === name)?.confirmedValue ?? null;
          return (
            <p key={d.id} className="text-muted">
              {displayFieldValue("supplier", value("supplier"))}:{" "}
              {displayFieldValue("totalAmount", value("totalAmount"))}
            </p>
          );
        })}
        <p className="text-lg font-bold tabular-nums">
          Claimed amount: {formatRand(claim.claimedAmountCents)}
        </p>
        <p className="text-sm text-muted">{excessSentence(claim)}</p>
      </Summary>

      {late && (
        <div className="flex flex-wrap items-center gap-2 rounded-control bg-warning-bg px-4 py-3 text-warning">
          <span>The assessor will see:</span>
          <FlagChip flag="LateNotification" />
        </div>
      )}
      {missing.length > 0 && (
        <p
          role="alert"
          className="rounded-control border-2 border-danger bg-danger-bg px-4 py-3 text-danger"
        >
          Before you can submit, please add: {missing.join(" and ")}.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-control bg-danger-bg px-4 py-3 text-danger">
          {error}
        </p>
      )}

      <Checkbox
        label="I confirm the information I've given is true and complete."
        checked={declared}
        onChange={(e) => setDeclared(e.target.checked)}
      />
      {!online && (
        <p className="text-sm text-muted">
          You're offline. Changes will be saved when you reconnect.
        </p>
      )}
      <Button
        onClick={submit}
        disabled={!declared || missing.length > 0 || !online}
        loading={submitting}
        loadingLabel="Submitting…"
      >
        Submit claim
      </Button>
    </div>
  );
}

function Summary({
  title,
  editTo,
  children,
}: {
  title: string;
  editTo: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        <Link
          to={editTo}
          aria-label={`Edit ${title.toLowerCase()}`}
          className="text-action underline-offset-4 hover:underline"
        >
          Edit
        </Link>
      </div>
      {children}
    </Card>
  );
}

function Submitted({ claim }: { claim: ClaimDetail }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 py-16 text-center">
      <CheckCircleIcon size={64} className="text-st-approved" />
      <h1 className="text-2xl font-semibold">Your claim has been submitted.</h1>
      <p className="text-3xl font-bold tracking-tight text-brand">{claim.claimNumber}</p>
      <p className="text-muted">We'll show updates here.</p>
      <StatusChip status="Submitted" />
      <Link
        to="/policyholder"
        className="inline-flex h-12 items-center rounded-control bg-action px-6 font-semibold text-surface hover:bg-action-hover"
      >
        Back to my claims
      </Link>
    </div>
  );
}
