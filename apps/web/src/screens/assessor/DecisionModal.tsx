import {
  amountPayable,
  formatRand,
  parseRand,
  RejectReason,
  REJECT_REASON_LABELS,
  type DecisionInput,
} from "@claimsmart/shared";
import { useState } from "react";
import { assessorApi } from "../../api/assessor";
import { ApiError } from "../../api/client";
import type { ClaimDetail } from "../../api/types";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { RadioCard } from "../../components/RadioCard";
import { Select } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import { TextField } from "../../components/TextField";

// M4 (PRD 8.2, BR6, BR7): Approve, Reject or Request more info, always with a
// comment. Approve shows what will be paid as the amount is typed.

type Outcome = DecisionInput["outcome"];
const TOO_SHORT = "Please write at least 10 characters.";

export function DecisionModal({
  claim,
  onClose,
  onDone,
}: {
  claim: ClaimDetail;
  onClose(): void;
  onDone(next: ClaimDetail): void;
}) {
  const [outcome, setOutcome] = useState<Outcome>("Approve");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const excess = claim.policy.applicableExcessCents;
  const approvedCents = parseRand(amount);
  const payable = approvedCents ? amountPayable(approvedCents, excess) : 0;

  async function confirm() {
    const found: Record<string, string> = {};
    if (outcome === "Approve" && !(approvedCents && approvedCents > 0))
      found.amount = "Please enter an amount like 4 850,00.";
    if (outcome === "Reject" && !reason) found.reason = "Please choose a reason.";
    if (comment.trim().length < 10) found.comment = TOO_SHORT;
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const decision: DecisionInput =
      outcome === "Approve"
        ? { outcome, approvedAmountCents: approvedCents!, comment: comment.trim() }
        : outcome === "Reject"
          ? { outcome, reason: reason as RejectReason, comment: comment.trim() }
          : { outcome, comment: comment.trim() };
    setSaving(true);
    setServerError(null);
    try {
      onDone(await assessorApi.decide(claim.id, decision));
    } catch (e) {
      if (e instanceof ApiError && e.fields.length > 0) {
        setErrors(
          Object.fromEntries(
            e.fields.map((f) => [f.path === "approvedAmountCents" ? "amount" : f.path, f.message]),
          ),
        );
      } else {
        setServerError(
          e instanceof ApiError ? e.message : "Something went wrong on our side. Please try again.",
        );
      }
      setSaving(false);
    }
  }

  return (
    <Modal
      title={`Make a decision · ${claim.claimNumber}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={outcome === "Reject" ? "danger" : "primary"}
            loading={saving}
            loadingLabel="Saving…"
            onClick={confirm}
          >
            Confirm decision
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <fieldset className="grid gap-3 sm:grid-cols-3">
          <legend className="sr-only">Decision</legend>
          {(
            [
              ["Approve", "Approve"],
              ["Reject", "Reject"],
              ["RequestMoreInfo", "Request more info"],
            ] as const
          ).map(([value, label]) => (
            <RadioCard
              key={value}
              name="outcome"
              value={value}
              label={label}
              checked={outcome === value}
              onChange={() => setOutcome(value)}
            />
          ))}
        </fieldset>

        {outcome === "Approve" && (
          <>
            <TextField
              label="Approved amount (R)"
              inputMode="decimal"
              value={amount}
              error={errors.amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <div className="flex flex-col gap-1 rounded-control bg-bg p-3 tabular-nums">
              <span>Excess: {formatRand(excess)}</span>
              <span className="font-bold">Amount payable: {formatRand(payable)}</span>
            </div>
            {approvedCents !== null && approvedCents > 0 && approvedCents <= excess && (
              <p role="status" className="rounded-control bg-warning-bg px-3 py-2 text-warning">
                The approved amount is not more than the excess. Nothing will be payable.
              </p>
            )}
          </>
        )}

        {outcome === "Reject" && (
          <Select
            label="Reason"
            value={reason}
            error={errors.reason}
            onChange={(e) => setReason(e.target.value)}
            options={[
              { value: "", label: "Choose a reason" },
              ...Object.values(RejectReason).map((r) => ({
                value: r,
                label: REJECT_REASON_LABELS[r],
              })),
            ]}
          />
        )}

        <TextArea
          label={
            outcome === "RequestMoreInfo"
              ? "What do you need from the policyholder?"
              : "Comment for the policyholder"
          }
          helper="At least 10 characters"
          rows={4}
          value={comment}
          error={errors.comment}
          onChange={(e) => setComment(e.target.value)}
        />

        {serverError && (
          <p role="alert" className="text-danger">
            {serverError}
          </p>
        )}
        <p className="text-sm text-muted">Decisions can't be changed after you confirm.</p>
      </div>
    </Modal>
  );
}
