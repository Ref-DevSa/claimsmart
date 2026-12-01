import { randomUUID, createHash } from "node:crypto";
import { basename } from "node:path";
import {
  ALLOWED_MIME_TYPES,
  ClaimEventAction,
  ClaimStatus,
  MAX_FILES_PER_CLAIM,
  type AllowedMimeType,
  type DocType,
} from "@claimsmart/shared";
import { fileTypeFromBuffer } from "file-type";
import { isValidObjectId } from "mongoose";
import { HttpError } from "../../middleware/errorHandler";
import { Claim, ClaimDocument, ClaimEvent } from "../../models";
import { toDocumentDto } from "../claims/claimDto";
import { loadClaim, type Actor } from "../claims/claimService";
import { claimChanged } from "../claims/errors";
import type { StorageService } from "../storage";

// PRD BR8: Supporting documents. Only the API touches storage, after checking
// who is asking (plan 11.2). Files get random names; people's file names are
// kept only as a label in the database.

/** How long a document link works (BR8). */
export const LINK_SECONDS = 5 * 60;

const UPLOAD_ALLOWED_IN: string[] = [ClaimStatus.Draft, ClaimStatus.MoreInfoNeeded];

export const MESSAGES = {
  fileType: "This file type isn't allowed. Please upload a PDF, JPG or PNG.",
  fileTooLarge: "This file is bigger than 10 MB. Please upload a smaller file.",
  tooManyFiles: "You can add up to 10 documents.",
  documentNotFound: "We couldn't find that document.",
};

const isAllowedMimeType = (mime: string | undefined): mime is AllowedMimeType =>
  (ALLOWED_MIME_TYPES as readonly (string | undefined)[]).includes(mime);

/** Keeps only a safe, readable label: no folders, no control characters, max 255. */
function cleanFileName(name: string): string {
  // Windows paths use "\", so turn them into "/" before taking the last part.
  const withoutFolders = basename(name.replaceAll("\\", "/"));
  // Drop invisible control characters (codes below 32, and 127).
  const visible = [...withoutFolders]
    .filter((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127)
    .join("")
    .trim();
  return (visible || "document").slice(0, 255);
}

export async function uploadDocument(
  actor: Actor,
  claimId: string,
  file: { buffer: Buffer; originalname: string },
  docType: DocType,
  storage: StorageService,
) {
  const { claim } = await loadClaim(actor, claimId);
  // BR5: files can be added to a Draft, or as part of a reply to "More info needed".
  if (!UPLOAD_ALLOWED_IN.includes(claim.status)) throw claimChanged();

  if ((await ClaimDocument.countDocuments({ claimId: claim._id })) >= MAX_FILES_PER_CLAIM) {
    throw new HttpError(422, "TOO_MANY_FILES", MESSAGES.tooManyFiles);
  }

  // BR8: the real type comes from the file's first bytes, never from its name.
  const detected = await fileTypeFromBuffer(file.buffer);
  const mimeType = detected?.mime;
  if (!isAllowedMimeType(mimeType)) {
    throw new HttpError(415, "FILE_TYPE_NOT_ALLOWED", MESSAGES.fileType);
  }

  const originalFileName = cleanFileName(file.originalname);
  const blobName = `${claim._id.toString()}/${randomUUID()}`;
  await storage.upload(blobName, file.buffer, mimeType);

  let document;
  try {
    document = await ClaimDocument.create({
      claimId: claim._id,
      docType,
      blobName,
      originalFileName,
      mimeType,
      sizeBytes: file.buffer.length,
      sha256: createHash("sha256").update(file.buffer).digest("hex"),
      uploadedBy: actor.id,
    });
  } catch (error) {
    // Never leave a stored file without a record pointing to it.
    await storage.delete(blobName).catch(() => undefined);
    throw error;
  }

  // BR12: adding a document is part of the claim's history (no status change).
  await ClaimEvent.create({
    claimId: claim._id,
    actorId: actor.id,
    actorRole: actor.role,
    action: ClaimEventAction.DocumentAdded,
    fromStatus: claim.status,
    toStatus: claim.status,
    comment: `${docType}: ${originalFileName}`,
    visibleToPolicyholder: true,
  });
  await Claim.updateOne({ _id: claim._id }, { $currentDate: { updatedAt: true } });

  return toDocumentDto(document.toObject());
}

/** BR8: a 5-minute, read-only link, only after checking the actor may see the claim. */
export async function getDocumentLink(
  actor: Actor,
  claimId: string,
  documentId: string,
  storage: StorageService,
) {
  const { claim } = await loadClaim(actor, claimId);
  const document = isValidObjectId(documentId)
    ? await ClaimDocument.findOne({ _id: documentId, claimId: claim._id }).lean()
    : null;
  if (!document) throw new HttpError(404, "DOCUMENT_NOT_FOUND", MESSAGES.documentNotFound);
  return storage.getReadUrl(document.blobName, {
    expiresInSeconds: LINK_SECONDS,
    fileName: document.originalFileName,
    contentType: document.mimeType,
  });
}
