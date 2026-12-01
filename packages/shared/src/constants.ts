// Limits from the PRD, kept in one place so the API and the web app agree.

/** BR8: largest upload allowed, in bytes (10 MB). */
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

/** BR8: most Supporting documents on one claim. */
export const MAX_FILES_PER_CLAIM = 10;

/** BR8: the only file types allowed. */
export const ALLOWED_MIME_TYPES = Object.freeze([
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const);
export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

/** BR10: below this, a Suggested field is shown as "Low confidence". */
export const LOW_CONFIDENCE_THRESHOLD = 0.8;

/** BR6: shortest comment an assessor may write with a decision. */
export const MIN_DECISION_COMMENT_LENGTH = 10;

/** BR3: claim number format, e.g. CS-2026-000123. */
export const CLAIM_NUMBER_PATTERN = /^CS-\d{4}-\d{6}$/;
