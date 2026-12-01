import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../../", import.meta.url);
const readJson = (path: string) => JSON.parse(readFileSync(new URL(path, root), "utf8"));

// Plan Section 4.1. Adding anything else needs the owner's approval (Rule 17).
// @types/* packages, @eslint/js and globals are the official helpers of the
// listed tools (TypeScript, ESLint) and are allowed with them.
const ALLOWED = new Set([
  "@claimsmart/shared",
  "zod",
  "react",
  "react-dom",
  // Added with the owner's approval on 01 Dec 2026 (plan question 22b): self-hosted Inter.
  "@fontsource-variable/inter",
  "vite",
  "@vitejs/plugin-react",
  "tailwindcss",
  "@tailwindcss/vite",
  "react-router",
  "@tanstack/react-query",
  "@azure/msal-browser",
  "@azure/msal-react",
  "express",
  "helmet",
  "cors",
  "express-rate-limit",
  "multer",
  "file-type",
  "pino",
  "pino-http",
  "mongoose",
  "jose",
  "@azure/identity",
  "@azure/storage-blob",
  "@azure/ai-content-understanding",
  "@azure/monitor-opentelemetry",
  "vitest",
  "@vitest/coverage-v8",
  "supertest",
  "mongodb-memory-server",
  "@testing-library/react",
  "@testing-library/user-event",
  "@testing-library/jest-dom",
  "jsdom",
  "msw",
  "@playwright/test",
  "@axe-core/playwright",
  "azurite",
  "eslint",
  "@eslint/js",
  "globals",
  "typescript-eslint",
  "prettier",
  "tsx",
  "typescript",
]);

const PACKAGE_FILES = [
  "package.json",
  "apps/api/package.json",
  "apps/web/package.json",
  "packages/shared/package.json",
];

describe("T-SETUP-1 Node version and libraries", () => {
  it("runs on Node 22 or 24 (both LTS; decision 01 Dec 2026)", () => {
    const major = Number(process.versions.node.split(".")[0]);
    expect([22, 24]).toContain(major);
  });

  it("uses npm workspaces apps/* and packages/*", () => {
    expect(readJson("package.json").workspaces).toEqual(["apps/*", "packages/*"]);
  });

  it.each(PACKAGE_FILES)("%s lists only libraries from plan Section 4.1", (file) => {
    const pkg = readJson(file);
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    const notAllowed = names.filter((n) => !ALLOWED.has(n) && !n.startsWith("@types/"));
    expect(notAllowed).toEqual([]);
  });

  it("has every root script from plan Section 4.3 that exists at B0", () => {
    const scripts = readJson("package.json").scripts;
    for (const name of ["test", "lint", "typecheck", "scan:secrets", "build", "check"]) {
      expect(scripts, `missing script ${name}`).toHaveProperty(name);
    }
  });
});
