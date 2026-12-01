import { z } from "zod";

// PRD BR19: free text (incident description, comments) is at most 2 000 characters.
export const MAX_TEXT_LENGTH = 2000;

/**
 * A zod schema for free text typed by a person. It trims spaces and enforces the
 * BR19 limit. Used by the API (to reject bad input) and later by the web forms
 * (to show the same rule before sending), so both sides always agree.
 */
export function freeText(options: { min?: number } = {}) {
  let schema = z
    .string()
    .trim()
    .max(MAX_TEXT_LENGTH, `Must be ${MAX_TEXT_LENGTH} characters or fewer.`);
  if (options.min) {
    schema = schema.min(options.min, `Must be at least ${options.min} characters.`);
  }
  return schema;
}
