import { useEffect, useState } from "react";
import { claimsApi } from "../api/claims";
import type { ClaimDocument } from "../api/types";
import { DOC_TYPE_LABELS } from "../lib/labels";

// S8 left panel: one tab per document; the chosen one opens through a fresh
// 5-minute, read-only link (BR8). PDFs in a frame, photos as images.

export function DocumentViewer({
  claimId,
  documents,
}: {
  claimId: string;
  documents: ClaimDocument[];
}) {
  const [selectedId, setSelectedId] = useState(documents[0]?.id ?? null);
  const selected = documents.find((d) => d.id === selectedId) ?? documents[0] ?? null;
  const [link, setLink] = useState<{ id: string; url: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setFailed(false);
    claimsApi
      .documentLink(claimId, selected.id)
      .then((l) => !cancelled && setLink({ id: selected.id, url: l.url }))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [claimId, selected]);

  if (!selected) return <p className="text-muted">No documents on this claim.</p>;
  const url = link?.id === selected.id ? link.url : null;

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Documents" className="flex flex-wrap gap-2">
        {documents.map((doc) => (
          <button
            key={doc.id}
            type="button"
            role="tab"
            aria-selected={doc.id === selected.id}
            onClick={() => setSelectedId(doc.id)}
            className={`min-h-11 rounded-control border px-3 py-2 text-sm ${doc.id === selected.id ? "border-2 border-action bg-surface font-semibold" : "border-border bg-bg"}`}
          >
            {doc.originalFileName} ({DOC_TYPE_LABELS[doc.docType]})
          </button>
        ))}
      </div>
      <div role="tabpanel" className="overflow-hidden rounded-card border border-border bg-bg">
        {failed ? (
          <p role="alert" className="p-4 text-danger">
            This link has expired. Please close and open the document again.
          </p>
        ) : !url ? (
          <p role="status" className="p-4">
            Loading…
          </p>
        ) : selected.mimeType.startsWith("image/") ? (
          <img
            src={url}
            alt={selected.originalFileName}
            className="max-h-[70vh] w-full object-contain"
          />
        ) : (
          <iframe src={url} title={selected.originalFileName} className="h-[70vh] w-full" />
        )}
      </div>
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-action underline-offset-4 hover:underline"
        >
          Open in a new tab (link works for 5 minutes)
        </a>
      )}
    </div>
  );
}
