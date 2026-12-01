import { ExtractionFieldName, parseRand } from "@claimsmart/shared";
import { useState, type FormEvent } from "react";
import { claimsApi } from "../api/claims";
import { ApiError } from "../api/client";
import type { ClaimDocument, ExtractionField, FieldValue } from "../api/types";
import { confidenceWord, displayFieldValue, FIELD_LABELS } from "../lib/format";
import { Button } from "./Button";
import { CheckIcon, SparkleIcon } from "./icons";
import { TextField } from "./TextField";

// PRD BR9, BR10, BR17 on S4: the AI SUGGESTS (purple), the person confirms or
// corrects every field. If the AI couldn't read the document, the person types it.

const NAMES = Object.values(ExtractionFieldName);

/** Turns what was typed into the value the API expects, or an error message. */
function parseField(
  name: ExtractionFieldName,
  raw: string,
): { value?: string | number; error?: string } {
  const text = raw.trim();
  if (!text) return { error: "This field is required." };
  if (name === "totalAmount") {
    const cents = parseRand(text);
    return cents && cents > 0
      ? { value: cents }
      : { error: "Please enter an amount like 4 850,00." };
  }
  if (name === "documentDate" && !/^\d{4}-\d{2}-\d{2}$/.test(text))
    return { error: "Please choose a date." };
  return { value: text };
}

/** The value to show in an input when editing. */
function editableValue(name: ExtractionFieldName, value: FieldValue): string {
  if (value === null) return "";
  if (name === "totalAmount" && typeof value === "number")
    return (value / 100).toFixed(2).replace(".", ",");
  return String(value);
}

const inputType = (name: ExtractionFieldName) => (name === "documentDate" ? "date" : "text");

interface Props {
  claimId: string;
  document: ClaimDocument;
  onChanged(): void;
}

export function ExtractionCard({ claimId, document, onChanged }: Props) {
  const extraction = document.extraction;
  const kind = document.docType === "Invoice" ? "invoice" : "quote";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(fields: Array<{ name: string; value: string | number }>) {
    setBusy(true);
    setError(null);
    try {
      await claimsApi.confirmFields(claimId, document.id, fields);
      onChanged();
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Something went wrong on our side. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function retry() {
    setBusy(true);
    try {
      await claimsApi.retryExtraction(claimId, document.id);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  if (!extraction || extraction.status === "Skipped") return null;

  if (extraction.status === "Pending") {
    return (
      <div role="status" aria-busy="true" className="flex flex-col gap-2 rounded-control bg-bg p-4">
        <p className="flex items-center gap-2 font-semibold">
          <span
            className="size-4 animate-spin rounded-full border-2 border-ai border-t-transparent"
            aria-hidden="true"
          />
          Reading your document…
        </p>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} aria-hidden="true" className="h-5 w-3/4 animate-pulse rounded bg-skeleton" />
        ))}
      </div>
    );
  }

  const fieldsByName = new Map(extraction.fields.map((f) => [f.name, f]));
  const allConfirmed = NAMES.every((n) => fieldsByName.get(n)?.confirmedValue != null);

  if (extraction.status === "Failed" && !allConfirmed) {
    return (
      <ManualEntry
        kind={kind}
        fields={fieldsByName}
        busy={busy}
        error={error}
        onSave={save}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-control border border-ai-bg bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Details from your {kind}</h3>
        {extraction.status === "Done" && (
          <span className="inline-flex items-center gap-1 rounded-control bg-ai-bg px-2 py-0.5 text-sm font-semibold text-ai">
            <SparkleIcon size={14} />
            Suggested by AI. Please check
          </span>
        )}
      </div>
      <ul className="flex flex-col gap-3">
        {NAMES.map((name) => (
          <FieldRow
            key={name}
            name={name}
            field={fieldsByName.get(name)}
            busy={busy}
            onSave={(value) => save([{ name, value }])}
          />
        ))}
      </ul>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

function FieldRow({
  name,
  field,
  busy,
  onSave,
}: {
  name: ExtractionFieldName;
  field: ExtractionField | undefined;
  busy: boolean;
  onSave(value: string | number): void;
}) {
  const label = FIELD_LABELS[name];
  const suggested = field?.suggestedValue ?? null;
  const confirmed = field?.confirmedValue ?? null;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | undefined>();

  const startEditing = () => {
    setDraft(editableValue(name, confirmed ?? suggested));
    setError(undefined);
    setEditing(true);
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = parseField(name, draft);
    if (parsed.error) return setError(parsed.error);
    setEditing(false);
    onSave(parsed.value!);
  }

  if (editing) {
    return (
      <li>
        <form onSubmit={submit} className="flex flex-col gap-2 rounded-control bg-bg p-3">
          <TextField
            label={label}
            type={inputType(name)}
            value={draft}
            error={error}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" aria-label={`Save ${label}`} disabled={busy}>
              Save
            </Button>
            <Button variant="link" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      className={`flex flex-wrap items-center justify-between gap-3 rounded-control p-3 ${field?.lowConfidence && confirmed === null ? "border-2 border-warning bg-warning-bg/40" : "border border-border"}`}
    >
      <div className="flex min-w-0 flex-col">
        <span className="text-sm text-muted">{label}</span>
        <span className="break-words font-semibold tabular-nums">
          {displayFieldValue(name, confirmed ?? suggested)}
        </span>
        {confirmed === null && (
          <span className="text-sm text-muted">
            Confidence: {confidenceWord(field?.confidence ?? null)}
          </span>
        )}
        {confirmed === null && field?.lowConfidence && (
          <span className="text-sm font-semibold text-warning">
            Low confidence. Please check carefully
          </span>
        )}
      </div>
      {confirmed !== null ? (
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-st-approved">
            <CheckIcon size={16} />
            Confirmed
          </span>
          <Button variant="link" aria-label={`Edit ${label}`} onClick={startEditing}>
            Change
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Button variant="link" aria-label={`Edit ${label}`} onClick={startEditing}>
            Edit
          </Button>
          <Button
            aria-label={`Confirm ${label}`}
            disabled={busy || suggested === null}
            onClick={() => suggested !== null && onSave(suggested)}
          >
            Confirm
          </Button>
        </div>
      )}
    </li>
  );
}

function ManualEntry({
  kind,
  fields,
  busy,
  error,
  onSave,
  onRetry,
}: {
  kind: string;
  fields: Map<string, ExtractionField>;
  busy: boolean;
  error: string | null;
  onSave(fields: Array<{ name: string; value: string | number }>): void;
  onRetry(): void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      NAMES.map((n) => [n, editableValue(n, fields.get(n)?.confirmedValue ?? null)]),
    ),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const parsed: Array<{ name: string; value: string | number }> = [];
    for (const name of NAMES) {
      const result = parseField(name, values[name] ?? "");
      if (result.error) nextErrors[name] = result.error;
      else parsed.push({ name, value: result.value! });
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) onSave(parsed);
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-control border border-border bg-surface p-4"
    >
      <h3 className="font-semibold">Details from your {kind}</h3>
      <p className="text-muted">
        We couldn't read this document automatically. Please type the details yourself.
      </p>
      {NAMES.map((name) => (
        <TextField
          key={name}
          label={FIELD_LABELS[name]}
          type={inputType(name)}
          value={values[name] ?? ""}
          error={errors[name]}
          onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
        />
      ))}
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={busy} loadingLabel="Saving…">
          Save details
        </Button>
        <Button variant="link" onClick={onRetry} disabled={busy}>
          Try again
        </Button>
      </div>
    </form>
  );
}
