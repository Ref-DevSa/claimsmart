import { claimTypesFor, todayInSouthAfrica, type ClaimType } from "@claimsmart/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { claimsApi, queryKeys, usePolicies } from "../../api/claims";
import { ApiError } from "../../api/client";
import type { ClaimDetail, Notice } from "../../api/types";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { ErrorState } from "../../components/ErrorState";
import { RadioCard } from "../../components/RadioCard";
import { Skeleton } from "../../components/Skeleton";
import { StepIndicator } from "../../components/StepIndicator";
import { TextArea } from "../../components/TextArea";
import { TextField } from "../../components/TextField";
import { insuredItemText, policyLabel } from "../../lib/format";
import { CLAIM_TYPE_LABELS } from "../../lib/labels";
import { STEPS, useDraft } from "./useDraft";

// S3 (PRD 8.2, US4, US5): step 1, what happened. Works for a new claim
// (/claims/new) and for continuing a Draft (/claims/:id/edit/incident).

type Errors = Partial<
  Record<"policy" | "claimType" | "date" | "place" | "description" | "sapsCaseNumber", string>
>;
const REQUIRED = "This field is required.";

export function IncidentStep() {
  const { id } = useParams();
  return id ? <ExistingDraft id={id} /> : <IncidentForm />;
}

function ExistingDraft({ id }: { id: string }) {
  const draft = useDraft(id);
  if (!draft.claim) return <>{draft.gate}</>;
  return <IncidentForm claim={draft.claim} />;
}

function IncidentForm({ claim }: { claim?: ClaimDetail }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const policies = usePolicies();
  const [claimId, setClaimId] = useState(claim?.id ?? null);
  const [policyId, setPolicyId] = useState(claim?.policy.id ?? "");
  const [claimType, setClaimType] = useState<ClaimType | "">(claim?.claimType ?? "");
  const [date, setDate] = useState(claim?.incident.date ?? "");
  const [time, setTime] = useState(claim?.incident.time ?? "");
  const [place, setPlace] = useState(claim?.incident.place ?? "");
  const [description, setDescription] = useState(claim?.incident.description ?? "");
  const [saps, setSaps] = useState(claim?.incident.sapsCaseNumber ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [notices, setNotices] = useState<Notice[]>([]);
  const [noticesSeen, setNoticesSeen] = useState(false);
  const [saving, setSaving] = useState<"continue" | "exit" | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  if (policies.isPending)
    return (
      <div className="mx-auto max-w-2xl p-6">
        <Skeleton lines={4} label="Loading your policies" />
      </div>
    );
  if (policies.isError)
    return (
      <div className="mx-auto max-w-2xl p-6">
        <ErrorState onRetry={() => void policies.refetch()} />
      </div>
    );

  const policy = policies.data.find((p) => p.id === policyId);
  const isTheft = claimType === "MotorTheft";

  function validate(): Errors {
    const found: Errors = {};
    if (!policyId) found.policy = "Please choose a policy.";
    if (!claimType) found.claimType = "Please choose the type of claim.";
    if (!date) found.date = REQUIRED;
    if (!place.trim()) found.place = REQUIRED;
    if (!description.trim()) found.description = REQUIRED;
    if (isTheft && !saps.trim()) found.sapsCaseNumber = REQUIRED;
    return found;
  }

  async function save(event: FormEvent | null, then: "continue" | "exit") {
    event?.preventDefault();
    const found = validate();
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length > 0) return;
    setSaving(then);
    try {
      let id = claimId;
      if (!id) {
        id = (await claimsApi.create(policyId, claimType as ClaimType)).id;
        setClaimId(id);
      }
      const result = await claimsApi.update(id, {
        incident: {
          date,
          time: time || null,
          place: place.trim(),
          description: description.trim(),
          sapsCaseNumber: isTheft ? saps.trim() : null,
        },
      });
      client.setQueryData(queryKeys.claim(id), result.claim);
      void client.invalidateQueries({ queryKey: queryKeys.claims });
      // BR2, BR16: warnings don't block, but the person sees them once first.
      if (then === "continue" && result.notices.length > 0 && !noticesSeen) {
        setNotices(result.notices);
        setNoticesSeen(true);
        return;
      }
      navigate(then === "exit" ? "/policyholder" : `/claims/${id}/edit/documents`);
    } catch (e) {
      if (e instanceof ApiError && e.fields.length > 0) {
        const mapped: Errors = {};
        for (const f of e.fields) {
          const key = f.path.replace("incident.", "") as keyof Errors;
          mapped[key] = f.message;
        }
        setErrors(mapped);
      } else {
        setServerError(
          e instanceof ApiError ? e.message : "Something went wrong on our side. Please try again.",
        );
      }
    } finally {
      setSaving(null);
    }
  }

  const errorCount = Object.values(errors).filter(Boolean).length;
  const today = todayInSouthAfrica();

  return (
    <form
      noValidate
      onSubmit={(e) => save(e, "continue")}
      className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pb-16 pt-6 sm:px-8"
    >
      <h1 className="text-2xl font-semibold tracking-tight">
        {claim ? "Your claim" : "New claim"}
      </h1>
      <StepIndicator current={1} steps={STEPS} />

      {errorCount > 0 && (
        <div
          role="alert"
          className="rounded-control border-2 border-danger bg-danger-bg px-4 py-3 font-semibold text-danger"
        >
          Please fix {errorCount} {errorCount === 1 ? "thing" : "things"} before you continue
        </div>
      )}
      {serverError && (
        <p role="alert" className="rounded-control bg-danger-bg px-4 py-3 text-danger">
          {serverError}
        </p>
      )}

      {claim ? (
        <Card className="flex flex-col gap-1">
          <p className="font-semibold">{policyLabel(claim.policy)}</p>
          <p className="text-muted">
            {insuredItemText(claim.policy)} · {CLAIM_TYPE_LABELS[claim.claimType]}
          </p>
        </Card>
      ) : (
        <>
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-base font-semibold">
              Which policy is this claim for?
            </legend>
            {policies.data.map((p) => (
              <RadioCard
                key={p.id}
                name="policy"
                value={p.id}
                label={policyLabel(p)}
                description={insuredItemText(p)}
                disabled={p.status !== "Active"}
                note={p.status !== "Active" ? "This policy is not active" : undefined}
                checked={policyId === p.id}
                onChange={() => {
                  setPolicyId(p.id);
                  setClaimType("");
                }}
              />
            ))}
            {errors.policy && <p className="text-sm text-danger">{errors.policy}</p>}
          </fieldset>

          {policy && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-2 text-base font-semibold">What type of claim is it?</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {claimTypesFor(policy.type).map((type) => (
                  <RadioCard
                    key={type}
                    name="claimType"
                    value={type}
                    label={CLAIM_TYPE_LABELS[type]}
                    checked={claimType === type}
                    onChange={() => setClaimType(type)}
                  />
                ))}
              </div>
              {errors.claimType && <p className="text-sm text-danger">{errors.claimType}</p>}
            </fieldset>
          )}
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="When did it happen?"
          type="date"
          max={today}
          value={date}
          error={errors.date}
          onChange={(e) => setDate(e.target.value)}
        />
        <TextField
          label="Time (optional)"
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
      </div>
      <TextField
        label="Where did it happen?"
        helper="Suburb or town"
        value={place}
        error={errors.place}
        maxLength={120}
        onChange={(e) => setPlace(e.target.value)}
      />
      <TextArea
        label="What happened?"
        value={description}
        error={errors.description}
        onChange={(e) => setDescription(e.target.value)}
      />
      {isTheft && (
        <TextField
          label="SAPS case number"
          helper="The reference the police gave you"
          value={saps}
          error={errors.sapsCaseNumber}
          maxLength={40}
          onChange={(e) => setSaps(e.target.value)}
        />
      )}

      {notices.map((notice) => (
        <p
          key={notice.code}
          role="status"
          className="rounded-control bg-warning-bg px-4 py-3 text-warning"
        >
          {notice.message}
        </p>
      ))}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          type="submit"
          loading={saving === "continue"}
          loadingLabel="Saving…"
          disabled={saving !== null}
        >
          Save and continue
        </Button>
        <Button variant="link" disabled={saving !== null} onClick={() => save(null, "exit")}>
          Save draft and exit
        </Button>
        {!claim && (
          <Link
            to="/policyholder"
            className="text-muted underline-offset-4 hover:underline sm:ml-auto"
          >
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
