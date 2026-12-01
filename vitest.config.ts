import { defineConfig } from "vitest/config";

// One test run for the whole repository. Each workspace is a Vitest "project"
// so it can have its own environment (Node for the API, jsdom for the web app).
export default defineConfig({
  test: {
    projects: ["packages/shared", "apps/api", "apps/web", "tests/repo"],
    coverage: {
      provider: "v8",
      include: ["packages/shared/src/**", "apps/api/src/**", "apps/web/src/**"],
      // Start-up files only wire things together; everything they call is tested.
      exclude: [
        "**/*.d.ts",
        "apps/web/src/main.tsx",
        "apps/api/src/server.ts",
        "apps/api/src/seed/run.ts",
      ],
      // Plan Section 12.5: shared >= 95%, api >= 80%, web >= 70% of lines.
      thresholds: {
        "packages/shared/src/**": { lines: 95 },
        "apps/api/src/**": { lines: 80 },
        "apps/web/src/**": { lines: 70 },
      },
    },
  },
});
