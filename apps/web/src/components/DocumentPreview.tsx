import { useEffect, useState } from "react";
import { claimsApi } from "../api/claims";
import type { ClaimDocument } from "../api/types";
import { DOC_TYPE_LABELS } from "../lib/labels";
import { formatDateTime } from "../lib/format";
import { Button } from "./Button";
import { Modal } from "./Modal";

// M1: opens the document through a fresh 5-minute, read-only link (BR8).

export function DocumentPreview({
  claimId,
  document,
  onClose,
}: {
  claimId: string;
  document: ClaimDocument;
  onClose(): void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    claimsApi
      .documentLink(claimId, document.id)
      .then((link) => !cancelled && setUrl(link.url))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [claimId, document.id]);

  const isImage = document.mimeType.startsWith("image/");
  return (
    <Modal
      title={document.originalFileName}
      onClose={onClose}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <p className="mb-3 text-sm text-muted">
        {DOC_TYPE_LABELS[document.docType]} · Uploaded {formatDateTime(document.uploadedAt)}
      </p>
      {failed ? (
        <p role="alert" className="text-danger">
          This link has expired. Please close and open the document again.
        </p>
      ) : !url ? (
        <p role="status">Loading…</p>
      ) : isImage ? (
        <img
          src={url}
          alt={document.originalFileName}
          title={document.originalFileName}
          className="max-h-[60vh] w-full rounded-control object-contain"
        />
      ) : (
        <iframe
          src={url}
          title={document.originalFileName}
          className="h-[60vh] w-full rounded-control border border-border"
        />
      )}
    </Modal>
  );
}
