import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const rootPath = fileURLToPath(new URL("../../", import.meta.url));
const script = join(rootPath, "scripts", "scan-secrets.mjs");

function runScan(args: string[]) {
  return spawnSync(process.execPath, [script, ...args], { cwd: rootPath, encoding: "utf8" });
}

// Fake secrets are built at run time so this test file never contains one itself.
const fakeKey = ["Zm9v", "YmFy".repeat(12), "=="].join("");
const FAKES: Array<[string, string]> = [
  [
    "storage connection string",
    `DefaultEndpointsProtocol=https;AccountName=demo;AccountKey=${fakeKey};EndpointSuffix=core.windows.net`,
  ],
  [
    "database connection string",
    ["mongodb://demo", fakeKey].join(":") + "@demo.mongo.cosmos.azure.com:10255/",
  ],
  ["private key", ["-----BEGIN", "PRIVATE KEY-----"].join(" ") + "\nabc\n"],
  ["api key assignment", `const apiKey = "${"a1B2c3D4e5F6g7H8i9J0".repeat(2)}";`],
];

const dir = mkdtempSync(join(tmpdir(), "claimsmart-scan-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("T-SETUP-3 secret scan", () => {
  it.each(FAKES)("fails on a file containing a %s", (name, content) => {
    const file = join(dir, `${name.replace(/\s/g, "-")}.txt`);
    writeFileSync(file, content);
    const result = runScan([file]);
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain("Possible secret");
  });

  it("passes on a harmless file", () => {
    const file = join(dir, "clean.txt");
    writeFileSync(file, "MONGODB_URI=\nPORT=3001\n");
    expect(runScan([file]).status).toBe(0);
  });

  it("passes on the clean repository", () => {
    const result = runScan([]);
    expect(result.stdout + result.stderr).not.toContain("Possible secret");
    expect(result.status).toBe(0);
  });
});
