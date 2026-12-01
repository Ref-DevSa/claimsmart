import { ExtractionFieldName, requiredDocuments } from "@claimsmart/shared";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { ClaimDocument } from "../../api/types";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { DocumentPreview } from "../../components/DocumentPreview";
import { DocumentUpload } from "../../components/DocumentUpload";
import { ExtractionCard } from "../../components/ExtractionCard";
import { CheckIcon } from "../../components/icons";
import { StepIndicator } from "../../components/StepIndicator";
import { fileSize } from "../../lib/format";
import { DOC_TYPE_LABELS } from "../../lib/labels";
import { STEPS, useDraft } from "./useDraft";

// S4 (PRD 8.2, US6 to US8): step 2, documents. AI reads invoices and quotes;
// the person confirms every suggestion before continuing (BR9).

const readable = (d: ClaimDocument) => d.docType === "Invoice" || d.docType === "Quote";
const fullyConfirmed = (d: ClaimDocument) =>
  Object.values(ExtractionFieldName).every(
    (n) => d.extraction?.fields.find((f) => f.name === n)?.confirmedValue != null,
  );

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function DocumentsStep() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const draft = useDraft(id);
  const [preview, setPreview] = useState<ClaimDocument | null>(null);
  if (!draft.claim) return <>{draft.gate}</>;
  const { claim, refresh } = draft;

  const waiting = claim.documents.filter(readable).filter((d) => !fullyConfirmed(d));
  const canContinue = waiting.length === 0;
  const uploadedTypes = claim.documents.map((d) => d.docType);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pb-16 pt-6 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Your claim</h1>
      <StepIndicator current={2} steps={STEPS} />

      <section aria-labelledby="needed-title">
        <Card className="flex flex-col gap-2">
          <h2 id="needed-title" className="font-semibold">
            Documents needed for this claim
          </h2>
          <ul className="flex flex-col gap-1.5">
            {requiredDocuments(claim.claimType).map((req) => {
              const done = req.anyOf.some((t) => uploadedTypes.includes(t));
              return (
                <li key={req.label} className="flex items-center justify-between gap-3">
                  <span>{capitalise(req.label)}</span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-st-approved">
                      <CheckIcon size={16} />
                      Added
                    </span>
                  ) : (
                    <span className="text-sm text-muted">Not added yet</span>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      <DocumentUpload claimId={claim.id} count={claim.documents.length} onUploaded={refresh} />

      {claim.documents.length > 0 && (
        <ul aria-label="Your documents" className="flex flex-col gap-4">
          {claim.documents.map((doc) => (
            <li key={doc.id}>
              <Card className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-all font-semibold">{doc.originalFileName}</p>
                    <p className="text-sm text-muted">
                      {DOC_TYPE_LABELS[doc.docType]} · {fileSize(doc.sizeBytes)}
                    </p>
                  </div>
                  <Button
                    variant="link"
                    aria-label={`Preview ${doc.originalFileName}`}
                    onClick={() => setPreview(doc)}
                  >
                    Preview
                  </Button>
                </div>
                {readable(doc) && (
                  <ExtractionCard claimId={claim.id} document={doc} onChanged={refresh} />
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        {!canContinue && (
          <p className="text-sm text-muted">
            Please confirm or correct every suggested detail before you continue.
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            disabled={!canContinue}
            onClick={() => navigate(`/claims/${claim.id}/edit/review`)}
          >
            Continue to review
          </Button>
          <Link
            to={`/claims/${claim.id}/edit/incident`}
            className="text-action underline-offset-4 hover:underline"
          >
            Back
          </Link>
        </div>
      </div>

      {preview && (
        <DocumentPreview claimId={claim.id} document={preview} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}
