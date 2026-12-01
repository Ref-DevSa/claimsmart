import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("T-SETUP-8 line endings", () => {
  it(".gitattributes makes Git store text files with LF endings", () => {
    const text = readFileSync(new URL("../../.gitattributes", import.meta.url), "utf8");
    expect(text.split(/\r?\n/)).toContain("* text=auto eol=lf");
  });
});
