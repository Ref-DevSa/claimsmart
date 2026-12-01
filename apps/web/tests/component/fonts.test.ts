// @vitest-environment node
// Reads source files only, so it runs in plain Node.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

// T-SETUP-10 (plan 7.1, question 22b): Inter is served by ClaimSmart itself, so it
// looks the same on every device and no visitor's address is sent to a font host.
describe("T-SETUP-10 self-hosted Inter font", () => {
  it("the app loads the Inter font package from its own files", () => {
    expect(read("../../src/main.tsx")).toContain('import "@fontsource-variable/inter";');
  });

  it("the design tokens use Inter first", () => {
    expect(read("../../src/styles/index.css")).toMatch(/--font-sans:\s*"Inter Variable",/);
  });

  it("nothing loads fonts from another website", () => {
    for (const file of ["../../index.html", "../../src/styles/index.css"]) {
      expect(read(file)).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
    }
  });
});
