// @vitest-environment node
// This test only reads a file, so it runs in plain Node (no browser needed).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Plan 7.1 design tokens, as set in the preview and STITCH_PROMPTS.md (question 22).
const css = readFileSync(new URL("../../src/styles/index.css", import.meta.url), "utf8");

const TOKENS: Record<string, string> = {
  "--color-brand": "#0B2545",
  "--color-action": "#0F766E",
  "--color-action-hover": "#115E59",
  "--color-bg": "#F5F7FA",
  "--color-surface": "#FFFFFF",
  "--color-border": "#D1D5DB",
  "--color-ink": "#111827",
  "--color-muted": "#4B5563",
  "--color-danger": "#B91C1C",
  "--color-warning": "#92400E",
  "--color-warning-bg": "#FEF3C7",
  "--color-ai": "#7E22CE",
  "--color-ai-bg": "#F3E8FF",
  "--color-banner": "#1F2937",
  "--color-banner-bg": "#FDE68A",
};

describe("design tokens (plan 7.1)", () => {
  it.each(Object.entries(TOKENS))("%s is %s", (name, value) => {
    expect(css).toMatch(new RegExp(`${name}:\\s*${value};`, "i"));
  });

  it("sizes text in rem, so the browser's text size setting works (PRD 9.3)", () => {
    expect(css).not.toMatch(/font-size:\s*\d+px/);
  });
});
