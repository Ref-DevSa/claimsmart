import {
  ALLOWED_MIME_TYPES,
  DocType,
  MAX_FILE_SIZE_BYTES,
  MAX_FILES_PER_CLAIM,
} from "@claimsmart/shared";
import { useId, useState, type ChangeEvent } from "react";
import { claimsApi } from "../api/claims";
import { ApiError } from "../api/client";
import { DOC_TYPE_LABELS } from "../lib/labels";
import { Select } from "./Select";

// BR8: choose a document type, then a PDF, JPG or PNG up to 10 MB. The same
// checks run again on the API (by file content), so this is a friendly early warning.

const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
const MESSAGES = {
  fileType: "This file type isn't allowed. Please upload a PDF, JPG or PNG.",
  tooBig: "This file is bigger than 10 MB. Please upload a smaller file.",
  max: "You can add up to 10 documents.",
  failed: "Upload failed. Try again.",
};

function checkFile(file: File): string | null {
  const name = file.name.toLowerCase();
  const typeOk =
    (ALLOWED_MIME_TYPES as readonly string[]).includes(file.type) ||
    ALLOWED_EXTENSIONS.some((e) => name.endsWith(e));
  if (!typeOk) return MESSAGES.fileType;
  if (file.size > MAX_FILE_SIZE_BYTES) return MESSAGES.tooBig;
  return null;
}

export function DocumentUpload({
  claimId,
  count,
  defaultType = DocType.Quote,
  onUploaded,
}: {
  claimId: string;
  count: number;
  defaultType?: DocType;
  onUploaded(): void;
}) {
  const inputId = useId();
  const [docType, setDocType] = useState<DocType>(defaultType);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const full = count >= MAX_FILES_PER_CLAIM;

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const problem = checkFile(file);
    if (problem) return setError(problem);
    setError(null);
    setUploading(file.name);
    try {
      await claimsApi.upload(claimId, file, docType);
      onUploaded();
    } catch (e) {
      setError(
        e instanceof ApiError && e.status > 0 && e.code !== "INTERNAL"
          ? e.message
          : MESSAGES.failed,
      );
    } finally {
      setUploading(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Select
        label="Document type"
        value={docType}
        onChange={(e) => setDocType(e.target.value as DocType)}
        options={Object.values(DocType).map((t) => ({ value: t, label: DOC_TYPE_LABELS[t] }))}
      />
      <label
        htmlFor={inputId}
        className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed p-4 text-center ${full ? "cursor-not-allowed border-border bg-bg text-muted" : "cursor-pointer border-action bg-surface hover:bg-bg"}`}
      >
        <span className="font-semibold text-action">
          {uploading ? `Uploading ${uploading}…` : "Add document"}
        </span>
        <span className="text-sm text-muted">
          PDF, JPG or PNG, up to 10 MB. You can take a photo on your phone.
        </span>
      </label>
      <input
        id={inputId}
        type="file"
        aria-label="Add document"
        className="sr-only"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        disabled={full || uploading !== null}
        onChange={choose}
      />
      {full && <p className="text-sm text-muted">{MESSAGES.max}</p>}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
