import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const rootPath = fileURLToPath(new URL("../../", import.meta.url));

// Plan Section 6: every variable the app reads, by name only.
const EXPECTED = [
  "NODE_ENV",
  "PORT",
  "WEB_ORIGIN",
  "MONGODB_URI",
  "AUTH_MODE",
  "MOCK_AUTH_SIGNING_KEY",
  "ENTRA_TENANT_ID",
  "ENTRA_TENANT_SUBDOMAIN",
  "ENTRA_API_CLIENT_ID",
  "STORAGE_MODE",
  "AZURE_STORAGE_ACCOUNT_URL",
  "AZURITE_CONNECTION_STRING",
  "BLOB_CONTAINER",
  "EXTRACTION_MODE",
  "CONTENTUNDERSTANDING_ENDPOINT",
  "APPLICATIONINSIGHTS_CONNECTION_STRING",
  "VITE_API_BASE_URL",
  "VITE_AUTH_MODE",
  "VITE_ENTRA_CLIENT_ID",
  "VITE_ENTRA_AUTHORITY",
  "VITE_ENTRA_API_SCOPE",
];

// Only harmless local defaults may have a value in .env.example.
const SAFE_VALUES = new Set([
  "",
  "development",
  "3001",
  "http://localhost:5173",
  "http://localhost:3001",
  "mock",
  "memory",
  "claim-documents",
]);

function isIgnored(path: string): boolean {
  try {
    execFileSync("git", ["check-ignore", "-q", path], { cwd: rootPath });
    return true;
  } catch {
    return false;
  }
}

function readEnvExample() {
  return readFileSync(`${rootPath}.env.example`, "utf8")
    .split(/\r?\n/)
    .filter((line) => /^[A-Z0-9_]+=/.test(line))
    .map((line) => {
      const [name, ...rest] = line.split("=");
      return { name: name!, value: rest.join("=").split("#")[0]!.trim() };
    });
}

describe("T-SETUP-2 environment variables", () => {
  it(".env.example lists every variable in plan Section 6", () => {
    const names = readEnvExample().map((e) => e.name);
    expect(names.sort()).toEqual([...EXPECTED].sort());
  });

  it(".env.example contains no connection strings, keys or tenant values", () => {
    const unsafe = readEnvExample().filter((e) => !SAFE_VALUES.has(e.value));
    expect(unsafe).toEqual([]);
  });

  it.each([".env", "apps/api/.env", "apps/web/.env", "apps/api/.env.local"])(
    "git ignores %s",
    (path) => {
      expect(isIgnored(path)).toBe(true);
    },
  );

  it("git does not ignore .env.example", () => {
    expect(isIgnored(".env.example")).toBe(false);
  });
});
